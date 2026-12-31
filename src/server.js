const express = require('express');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const { parse: parseCsv } = require('csv-parse/sync');
const {
  db,
  OKANAGAN_COMMUNITIES,
  slugify,
  hashPassword,
  verifyPassword,
  estimateCoordinates,
  ensureCategory,
  makeUniqueBusinessSlug,
  hydrateBusiness,
  seedIfEmpty,
} = require('./db');
const { processImage, UPLOADS_ROOT } = require('./imageProcessor');
const {
  SUPPORT_EMAIL,
  isResendConfigured,
  sendInquiryEmail,
  sendWelcomeListingEmail,
  sendClaimNotificationEmail,
  sendClaimDecisionEmail,
  sendTestEmail,
} = require('./mailer');

const app = express();
const PORT = Number(process.env.PORT || 3456);

const readyPromise = seedIfEmpty().catch((err) => {
  console.error('Database initialization error:', err);
  throw err;
});

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(async (req, res, next) => {
  try {
    await readyPromise;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Server initialization error.' });
  }
});

// Static assets & SEO crawl endpoints
app.get('/robots.txt', (req, res) => {
  const siteUrl = process.env.SITE_URL || 'https://okanaganconnect.ca';
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /portal\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const siteUrl = (process.env.SITE_URL || 'https://okanaganconnect.ca').replace(/\/+$/, '');
  const staticUrls = ['/', '/businesses', '/things-to-do', '/community-events', '/home-and-living', '/community-spotlight', '/communities', '/become-a-partner', '/faqs'];
  const communityUrls = OKANAGAN_COMMUNITIES.map((c) => `/communities/${c.slug}`);
  const bizRows = db
    .prepare("SELECT slug, updated_at FROM businesses WHERE status = 'active' ORDER BY updated_at DESC")
    .all();

  const entries = [
    ...staticUrls.map((p) => `<url><loc>${siteUrl}${p}</loc><changefreq>weekly</changefreq></url>`),
    ...communityUrls.map((p) => `<url><loc>${siteUrl}${p}</loc><changefreq>weekly</changefreq></url>`),
    ...bizRows.map(
      (b) =>
        `<url><loc>${siteUrl}/businesses/${encodeURIComponent(b.slug)}</loc><changefreq>weekly</changefreq></url>`
    ),
  ];

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>`
  );
});

app.get('/favicon.ico', (req, res) => {
  res.type('image/svg+xml').send(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36"><rect width="36" height="36" rx="9" fill="#15293d"/><path d="M5 23.5L13.2 13.8L18.8 20L23.2 15.2L31 23.5Z" fill="#e3961d"/><path d="M5 26.2C9 24.4 13.5 27.6 18 25.8C22.5 24 27 27.4 31 25.6V30.5H5Z" fill="#4fa3d1"/></svg>`
  );
});
app.use('/uploads', express.static(UPLOADS_ROOT, { maxAge: '1h' }));
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

// ---- Auth Helpers ----
function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
  res.cookie('og_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 14 * 24 * 60 * 60 * 1000,
  });
  return token;
}

function getAuthUser(req) {
  const token = req.cookies?.og_session;
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.role, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }
  return { id: row.id, email: row.email, full_name: row.full_name, role: row.role };
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  const user = getAuthUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  req.user = user;
  next();
}

function extractDomain(urlOrEmail) {
  const str = String(urlOrEmail || '').trim().toLowerCase();
  if (!str) return '';
  if (str.includes('@')) {
    return str.split('@')[1].replace(/^www\./, '');
  }
  try {
    const parsed = new URL(str.startsWith('http') ? str : `https://${str}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const TIER_ORDER_SQL = `
  CASE tier
    WHEN 'premium' THEN 1
    WHEN 'standard' THEN 2
    WHEN 'basic' THEN 3
    WHEN 'chamber' THEN 4
    ELSE 5
  END
`;

// ---- Bootstrap & Public Directory API ----

app.get('/api/bootstrap', (req, res) => {
  const activeCategories = db
    .prepare(
      `SELECT c.name, c.slug, COUNT(b.id) AS count
       FROM categories c
       JOIN businesses b ON b.category_slug = c.slug AND b.status = 'active'
       GROUP BY c.id
       ORDER BY count DESC, c.name ASC`
    )
    .all();

  const allCategories = db
    .prepare('SELECT name, slug FROM categories ORDER BY name ASC')
    .all();

  const commCounts = db
    .prepare(
      `SELECT community, COUNT(*) AS count
       FROM businesses WHERE status = 'active'
       GROUP BY community`
    )
    .all();
  const countMap = Object.fromEntries(commCounts.map((r) => [r.community.toLowerCase(), r.count]));

  const communities = OKANAGAN_COMMUNITIES.map((c) => ({
    ...c,
    count: countMap[c.name.toLowerCase()] || 0,
  }));

  const spotlight = db
    .prepare(
      `SELECT * FROM businesses WHERE status = 'active' AND is_spotlight = 1
       ORDER BY updated_at DESC LIMIT 1`
    )
    .get();

  const featured = db
    .prepare(
      `SELECT * FROM businesses WHERE status = 'active' AND is_featured = 1
       ORDER BY is_spotlight DESC, ${TIER_ORDER_SQL}, name ASC LIMIT 12`
    )
    .all()
    .map(hydrateBusiness);

  const stats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalListings,
        SUM(CASE WHEN is_chamber_member = 1 THEN 1 ELSE 0 END) AS chamberMembers,
        SUM(CASE WHEN is_claimed = 0 THEN 1 ELSE 0 END) AS unclaimedListings
       FROM businesses WHERE status = 'active'`
    )
    .get();

  res.json({
    user: getAuthUser(req),
    activeCategories,
    allCategories,
    communities,
    spotlight: hydrateBusiness(spotlight),
    featured,
    stats: {
      totalListings: stats.totalListings || 0,
      chamberMembers: stats.chamberMembers || 0,
      unclaimedListings: stats.unclaimedListings || 0,
      activeCategoryCount: activeCategories.length,
    },
  });
});

app.get('/api/businesses', (req, res) => {
  const { q, category, community, chamber, claimed } = req.query;
  const where = ["status = 'active'"];
  const params = [];

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    where.push(
      '(name LIKE ? OR tagline LIKE ? OR description LIKE ? OR address LIKE ? OR category_slug LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }
  if (category && category !== 'all') {
    where.push('(category_slug = ? OR extra_categories LIKE ?)');
    params.push(String(category), `%"${String(category)}"%`);
  }
  if (community && community !== 'all') {
    where.push('lower(community) = lower(?)');
    params.push(String(community));
  }
  if (chamber === '1' || chamber === 'true') {
    where.push('is_chamber_member = 1');
  }
  if (claimed === '0') {
    where.push('is_claimed = 0');
  }

  const rows = db
    .prepare(
      `SELECT * FROM businesses
       WHERE ${where.join(' AND ')}
       ORDER BY is_spotlight DESC, is_featured DESC, ${TIER_ORDER_SQL}, name ASC`
    )
    .all(...params)
    .map(hydrateBusiness);

  res.json({ businesses: rows, total: rows.length });
});

app.get('/api/businesses/:slug', (req, res) => {
  const row = db
    .prepare('SELECT * FROM businesses WHERE slug = ?')
    .get(req.params.slug);
  if (!row) return res.status(404).json({ error: 'Business not found.' });

  const business = hydrateBusiness(row);
  const related = db
    .prepare(
      `SELECT * FROM businesses
       WHERE status = 'active' AND id != ? AND (category_slug = ? OR community = ?)
       ORDER BY (category_slug = ?) DESC, is_featured DESC, ${TIER_ORDER_SQL}
       LIMIT 3`
    )
    .all(row.id, row.category_slug, row.community, row.category_slug)
    .map(hydrateBusiness);

  res.json({ business, related });
});

app.post('/api/businesses/:slug/inquiries', async (req, res) => {
  const biz = db.prepare('SELECT id, name, slug, email FROM businesses WHERE slug = ?').get(req.params.slug);
  if (!biz) return res.status(404).json({ error: 'Business not found.' });

  const { sender_name, sender_email, sender_phone, message } = req.body || {};
  if (!sender_name || !sender_email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }

  const inquiry = {
    sender_name: String(sender_name).trim(),
    sender_email: String(sender_email).trim(),
    sender_phone: String(sender_phone || '').trim(),
    message: String(message).trim(),
  };

  db.prepare(
    'INSERT INTO inquiries (business_id, sender_name, sender_email, sender_phone, message) VALUES (?, ?, ?, ?, ?)'
  ).run(biz.id, inquiry.sender_name, inquiry.sender_email, inquiry.sender_phone, inquiry.message);

  const emailResult = await sendInquiryEmail({ business: biz, inquiry }).catch(() => ({ sent: false }));

  res.json({
    ok: true,
    emailSent: Boolean(emailResult?.sent),
    message: `Your inquiry has been sent to ${biz.name}.`,
  });
});

// ---- Auth Routes ----

app.get('/api/auth/me', (req, res) => {
  res.json({ user: getAuthUser(req) });
});

app.post('/api/auth/register', (req, res) => {
  const { full_name, email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!full_name || !cleanEmail || !password || String(password).length < 6) {
    return res
      .status(400)
      .json({ error: 'Full name, valid email, and password (6+ characters) are required.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }
  const info = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanEmail, String(full_name).trim(), hashPassword(password), 'partner');
  const userId = Number(info.lastInsertRowid);
  createSession(res, userId);
  res.json({
    user: { id: userId, email: cleanEmail, full_name: String(full_name).trim(), role: 'partner' },
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  createSession(res, user.id);
  res.json({
    user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.og_session;
  if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
  res.clearCookie('og_session', { path: '/' });
  res.json({ ok: true });
});

// ---- Automatic Image Resizing Upload API ----

app.post('/api/upload/image', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided.' });
    }
    const preset = ['logo', 'cover', 'gallery', 'promo'].includes(req.body?.preset)
      ? req.body.preset
      : 'cover';

    let crop = null;
    if (req.body?.crop) {
      try {
        crop = JSON.parse(req.body.crop);
      } catch {
        crop = null;
      }
    }

    const result = await processImage(req.file.buffer, preset, { crop });
    res.json({ ok: true, image: result });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Image processing failed.' });
  }
});

// ---- Self-Serve Partner Onboarding & Portal ----

app.post('/api/partner/onboard', async (req, res) => {
  try {
    let user = getAuthUser(req);
    const body = req.body || {};

    // Allow seamless account creation during step 1-4 onboarding if not yet signed in
    if (!user) {
      const cleanEmail = String(body.account_email || body.email || '').trim().toLowerCase();
      const fullName = String(body.account_name || body.name || 'Business Partner').trim();
      const password = String(body.account_password || '');
      if (!cleanEmail || password.length < 6) {
        return res
          .status(400)
          .json({ error: 'Please create your partner login (email and 6+ character password).' });
      }
      const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
      if (existing) {
        if (!verifyPassword(password, existing.password_hash)) {
          return res.status(409).json({
            error: 'An account with this email already exists. Please sign in or use the matching password.',
          });
        }
        user = existing;
      } else {
        const info = db
          .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
          .run(cleanEmail, fullName, hashPassword(password), 'partner');
        user = { id: Number(info.lastInsertRowid), email: cleanEmail, full_name: fullName, role: 'partner' };
      }
      createSession(res, user.id);
    }

    const businessName = String(body.name || '').trim();
    const categoryName = String(body.category || '').trim();
    if (!businessName || !categoryName) {
      return res.status(400).json({ error: 'Business name and category are required.' });
    }

    const cat = ensureCategory(categoryName);
    const extraCatSlugs = Array.isArray(body.extra_categories)
      ? body.extra_categories
          .map((c) => String(c || '').trim())
          .filter(Boolean)
          .map((c) => ensureCategory(c).slug)
          .filter((s) => s !== cat.slug)
      : [];

    const community = String(body.community || 'Kelowna').trim() || 'Kelowna';
    const address = String(body.address || '').trim();
    const tier = ['free', 'basic', 'standard', 'premium'].includes(body.tier)
      ? body.tier
      : 'basic';

    const slug = makeUniqueBusinessSlug(businessName);
    const coords = estimateCoordinates(address, community, businessName);
    const isFeatured = tier === 'premium' || Boolean(body.addon_homepage_spotlight) ? 1 : 0;
    const isSpotlight = Boolean(body.addon_homepage_spotlight) ? 1 : 0;

    const info = db
      .prepare(
        `INSERT INTO businesses (
          slug, owner_user_id, name, tagline, description, category_slug, extra_categories,
          community, address, city, province, service_area_only, service_areas, lat, lng,
          phone, email, website, social_links, tier, is_chamber_member, is_featured,
          is_spotlight, is_claimed, status, logo_url, logo_meta, cover_url, cover_thumb_url,
          cover_meta, gallery, promo_offer, cta_buttons, hours, video_url
        ) VALUES (
          ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, 'BC', ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?,
          ?, 1, 'active', ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?
        )`
      )
      .run(
        slug,
        user.id,
        businessName,
        String(body.tagline || '').trim(),
        String(body.description || '').trim(),
        cat.slug,
        JSON.stringify(extraCatSlugs),
        community,
        address,
        community,
        body.service_area_only ? 1 : 0,
        JSON.stringify(Array.isArray(body.service_areas) && body.service_areas.length ? body.service_areas : [community]),
        coords.lat,
        coords.lng,
        String(body.phone || '').trim(),
        String(body.email || user.email).trim(),
        String(body.website || '').trim(),
        JSON.stringify(body.social_links || {}),
        tier,
        body.is_chamber_member ? 1 : 0,
        isFeatured,
        isSpotlight,
        String(body.logo_url || ''),
        JSON.stringify(body.logo_meta || {}),
        String(body.cover_url || ''),
        String(body.cover_thumb_url || body.cover_url || ''),
        JSON.stringify(body.cover_meta || {}),
        JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []),
        JSON.stringify(body.promo_offer || {}),
        JSON.stringify(Array.isArray(body.cta_buttons) ? body.cta_buttons : []),
        JSON.stringify(body.hours || {}),
        String(body.video_url || '').trim()
      );

    const created = hydrateBusiness(
      db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(info.lastInsertRowid))
    );
    await sendWelcomeListingEmail({ business: created, user }).catch(() => {});
    res.json({ ok: true, business: created, user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role } });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not publish listing.' });
  }
});

app.get('/api/partner/my-listings', requireAuth, (req, res) => {
  const rows =
    req.user.role === 'admin'
      ? db.prepare('SELECT * FROM businesses ORDER BY updated_at DESC').all()
      : db
          .prepare('SELECT * FROM businesses WHERE owner_user_id = ? ORDER BY updated_at DESC')
          .all(req.user.id);

  const listings = rows.map(hydrateBusiness);
  const ids = listings.map((b) => b.id);
  let inquiries = [];
  if (ids.length > 0) {
    const placeholders = ids.map(() => '?').join(',');
    inquiries = db
      .prepare(
        `SELECT i.*, b.name AS business_name, b.slug AS business_slug
         FROM inquiries i JOIN businesses b ON b.id = i.business_id
         WHERE i.business_id IN (${placeholders})
         ORDER BY i.created_at DESC LIMIT 50`
      )
      .all(...ids);
  }

  const claims = db
    .prepare(
      `SELECT c.*, b.name AS business_name, b.slug AS business_slug
       FROM claim_requests c JOIN businesses b ON b.id = c.business_id
       WHERE c.user_id = ?
       ORDER BY c.created_at DESC`
    )
    .all(req.user.id);

  res.json({ listings, inquiries, claims });
});

app.put('/api/partner/listings/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Listing not found.' });
  if (existing.owner_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You do not have permission to edit this listing.' });
  }

  const b = req.body || {};
  const cat = b.category ? ensureCategory(b.category) : { slug: existing.category_slug };
  const community = b.community !== undefined ? String(b.community).trim() || 'Kelowna' : existing.community;
  const address = b.address !== undefined ? String(b.address).trim() : existing.address;
  const coords =
    address !== existing.address || community !== existing.community
      ? estimateCoordinates(address, community, b.name || existing.name)
      : { lat: existing.lat, lng: existing.lng };

  const tier = ['free', 'chamber', 'basic', 'standard', 'premium'].includes(b.tier)
    ? b.tier
    : existing.tier;

  db.prepare(
    `UPDATE businesses SET
      name = ?, tagline = ?, description = ?, category_slug = ?,
      community = ?, address = ?, city = ?, service_area_only = ?, service_areas = ?,
      lat = ?, lng = ?, phone = ?, email = ?, website = ?, tier = ?,
      is_featured = ?, logo_url = ?, logo_meta = ?, cover_url = ?, cover_thumb_url = ?,
      cover_meta = ?, gallery = ?, promo_offer = ?, cta_buttons = ?, hours = ?,
      video_url = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.name !== undefined ? String(b.name).trim() : existing.name,
    b.tagline !== undefined ? String(b.tagline).trim() : existing.tagline,
    b.description !== undefined ? String(b.description).trim() : existing.description,
    cat.slug,
    community,
    address,
    community,
    b.service_area_only !== undefined ? (b.service_area_only ? 1 : 0) : existing.service_area_only,
    b.service_areas !== undefined ? JSON.stringify(b.service_areas) : existing.service_areas,
    coords.lat,
    coords.lng,
    b.phone !== undefined ? String(b.phone).trim() : existing.phone,
    b.email !== undefined ? String(b.email).trim() : existing.email,
    b.website !== undefined ? String(b.website).trim() : existing.website,
    tier,
    tier === 'premium' ? 1 : existing.is_featured,
    b.logo_url !== undefined ? String(b.logo_url) : existing.logo_url,
    b.logo_meta !== undefined ? JSON.stringify(b.logo_meta) : existing.logo_meta,
    b.cover_url !== undefined ? String(b.cover_url) : existing.cover_url,
    b.cover_thumb_url !== undefined ? String(b.cover_thumb_url) : existing.cover_thumb_url,
    b.cover_meta !== undefined ? JSON.stringify(b.cover_meta) : existing.cover_meta,
    b.gallery !== undefined ? JSON.stringify(b.gallery) : existing.gallery,
    b.promo_offer !== undefined ? JSON.stringify(b.promo_offer) : existing.promo_offer,
    b.cta_buttons !== undefined ? JSON.stringify(b.cta_buttons) : existing.cta_buttons,
    b.hours !== undefined ? JSON.stringify(b.hours) : existing.hours,
    b.video_url !== undefined ? String(b.video_url).trim() : existing.video_url,
    id
  );

  res.json({ ok: true, business: hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(id)) });
});

// ---- Verified Claim Flow ----

app.post('/api/claim/:slug', async (req, res) => {
  const biz = db.prepare('SELECT * FROM businesses WHERE slug = ?').get(req.params.slug);
  if (!biz) return res.status(404).json({ error: 'Listing not found.' });
  if (biz.is_claimed) {
    return res.status(400).json({ error: 'This business listing has already been claimed.' });
  }

  const { full_name, business_email, password, contact_phone, verification_note, upgrade_tier } = req.body || {};
  let user = getAuthUser(req);
  const cleanEmail = String(business_email || user?.email || '').trim().toLowerCase();

  if (!cleanEmail) {
    return res.status(400).json({ error: 'Business email is required.' });
  }

  if (!user) {
    if (!full_name || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Please enter your full name and a 6+ character password.' });
    }
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      if (!verifyPassword(password, existing.password_hash)) {
        return res.status(409).json({ error: 'Account already exists with this email. Please sign in first.' });
      }
      user = existing;
    } else {
      const info = db
        .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(cleanEmail, String(full_name).trim(), hashPassword(password), 'partner');
      user = { id: Number(info.lastInsertRowid), email: cleanEmail, full_name: String(full_name).trim(), role: 'partner' };
    }
    createSession(res, user.id);
  }

  // Domain-match verification: auto-verify if business email domain matches listed website domain!
  const emailDomain = extractDomain(cleanEmail);
  const websiteDomain = extractDomain(biz.website);
  const freeDomains = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'shaw.ca', 'telus.net']);
  const autoVerified =
    Boolean(websiteDomain && emailDomain && emailDomain === websiteDomain && !freeDomains.has(emailDomain));

  const status = autoVerified ? 'approved' : 'pending';
  db.prepare(
    `INSERT INTO claim_requests (business_id, user_id, business_email, contact_phone, verification_note, auto_verified, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    biz.id,
    user.id,
    cleanEmail,
    String(contact_phone || '').trim(),
    String(verification_note || '').trim(),
    autoVerified ? 1 : 0,
    status
  );

  if (autoVerified) {
    const nextTier = ['basic', 'standard', 'premium'].includes(upgrade_tier) ? upgrade_tier : 'basic';
    db.prepare(
      `UPDATE businesses SET owner_user_id = ?, is_claimed = 1, tier = ?, email = COALESCE(NULLIF(email,''), ?), updated_at = datetime('now') WHERE id = ?`
    ).run(user.id, nextTier, cleanEmail, biz.id);
  }

  await sendClaimNotificationEmail({
    business: biz,
    claimantEmail: cleanEmail,
    claimantName: user.full_name || full_name || 'Business Owner',
    autoVerified,
    verificationNote: String(verification_note || '').trim(),
  }).catch(() => {});

  res.json({
    ok: true,
    autoVerified,
    status,
    message: autoVerified
      ? `Domain verified (${emailDomain})! You now own ${biz.name} and can edit it immediately in your Partner Portal.`
      : `Claim request submitted for ${biz.name}. Because the email domain didn't auto-match a listed website, an Okanagan Connect admin will verify ownership (1-click approval in Admin Console).`,
  });
});

// ---- Admin & Kelowna Chamber of Commerce Bulk Importer ----

app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const businesses = db
    .prepare(`SELECT * FROM businesses ORDER BY created_at DESC`)
    .all()
    .map(hydrateBusiness);

  const claims = db
    .prepare(
      `SELECT c.*, b.name AS business_name, b.slug AS business_slug, b.website AS business_website, u.full_name AS claimant_name
       FROM claim_requests c
       JOIN businesses b ON b.id = c.business_id
       JOIN users u ON u.id = c.user_id
       ORDER BY (c.status = 'pending') DESC, c.created_at DESC`
    )
    .all();

  const categories = db
    .prepare(
      `SELECT c.id, c.name, c.slug, COUNT(b.id) AS count
       FROM categories c
       LEFT JOIN businesses b ON b.category_slug = c.slug AND b.status = 'active'
       GROUP BY c.id
       ORDER BY count DESC, c.name ASC`
    )
    .all();

  res.json({
    businesses,
    claims,
    categories,
    resendConfigured: isResendConfigured(),
    supportEmail: SUPPORT_EMAIL,
  });
});

app.post('/api/admin/test-email', requireAdmin, async (req, res) => {
  if (!isResendConfigured()) {
    return res.status(400).json({
      error: `RESEND_API_KEY is not set yet on this environment. Add RESEND_API_KEY in Vercel Project Settings to send emails from ${SUPPORT_EMAIL}.`,
    });
  }
  const to = String(req.body?.to || SUPPORT_EMAIL).trim();
  const result = await sendTestEmail(to);
  if (!result.sent) {
    return res.status(502).json({ error: `Resend error: ${result.error || result.reason}` });
  }
  res.json({ ok: true, id: result.id, message: `Test email sent via Resend to ${to}!` });
});

app.post('/api/admin/claims/:id/decision', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { decision } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Invalid decision.' });
  }
  const claim = db.prepare('SELECT * FROM claim_requests WHERE id = ?').get(id);
  if (!claim) return res.status(404).json({ error: 'Claim request not found.' });
  const biz = db.prepare('SELECT name FROM businesses WHERE id = ?').get(claim.business_id);

  db.prepare('UPDATE claim_requests SET status = ? WHERE id = ?').run(decision, id);
  if (decision === 'approved') {
    db.prepare(
      `UPDATE businesses SET owner_user_id = ?, is_claimed = 1, email = COALESCE(NULLIF(email,''), ?), updated_at = datetime('now') WHERE id = ?`
    ).run(claim.user_id, claim.business_email, claim.business_id);
  }

  await sendClaimDecisionEmail({
    businessName: biz ? biz.name : 'Your Business',
    claimantEmail: claim.business_email,
    decision,
  }).catch(() => {});

  res.json({ ok: true });
});

app.patch('/api/admin/businesses/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM businesses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Business not found.' });

  const { is_featured, is_spotlight, status, tier, category } = req.body || {};
  const catSlug = category ? ensureCategory(category).slug : existing.category_slug;

  if (is_spotlight === true) {
    db.prepare('UPDATE businesses SET is_spotlight = 0').run();
  }

  db.prepare(
    `UPDATE businesses SET
      is_featured = ?, is_spotlight = ?, status = ?, tier = ?, category_slug = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
    is_spotlight !== undefined ? (is_spotlight ? 1 : 0) : existing.is_spotlight,
    status || existing.status,
    tier || existing.tier,
    catSlug,
    id
  );
  res.json({ ok: true, business: hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(id)) });
});

app.delete('/api/admin/businesses/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM businesses WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

app.get('/api/admin/chamber/template.csv', (req, res) => {
  const csv = [
    'name,address,category,community,phone,website',
    '"Okanagan Valley Floral Studio","1420 Pandosy St, Kelowna, BC V1Y 1P3","Florists & Event Design","Kelowna","(250) 555-0210","https://ovfloral.example.ca"',
    '"Kelowna Solar & Electrical","1955 Kirschner Rd, Kelowna, BC V1Y 4N7","Electrical & Solar","Kelowna","(250) 555-0211","https://kelownasolar.example.ca"',
    '"Mission Creek Physiotherapy","3151 Lakeshore Rd Unit 202, Kelowna, BC V1W 3S9","Physiotherapy & Rehab","Kelowna","(250) 555-0212","https://missioncreekphysio.example.ca"',
  ].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="kelowna-chamber-import-template.csv"');
  res.send(csv);
});

// Single Quick-Add Chamber Member (Logo + Name + Address + Individual Category)
app.post('/api/admin/chamber/single', requireAdmin, upload.single('logo'), async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim();
    const address = String(req.body?.address || '').trim();
    const categoryName = String(req.body?.category || '').trim();
    const community = String(req.body?.community || 'Kelowna').trim() || 'Kelowna';
    const phone = String(req.body?.phone || '').trim();
    const website = String(req.body?.website || '').trim();

    if (!name || !address || !categoryName) {
      return res.status(400).json({ error: 'Business name, address, and category are required.' });
    }

    let logoResult = null;
    if (req.file) {
      logoResult = await processImage(req.file.buffer, 'logo');
    }

    const cat = ensureCategory(categoryName);
    const slug = makeUniqueBusinessSlug(name);
    const coords = estimateCoordinates(address, community, name);

    const info = db
      .prepare(
        `INSERT INTO businesses (
          slug, name, tagline, description, category_slug, community, address, city, province,
          service_areas, lat, lng, phone, website, tier, is_chamber_member, is_claimed, status,
          logo_url, logo_meta
        ) VALUES (?, ?, 'Kelowna Chamber of Commerce Member', '', ?, ?, ?, ?, 'BC', ?, ?, ?, ?, ?, 'chamber', 1, 0, 'active', ?, ?)`
      )
      .run(
        slug,
        name,
        cat.slug,
        community,
        address,
        community,
        JSON.stringify([community]),
        coords.lat,
        coords.lng,
        phone,
        website,
        logoResult ? logoResult.url : '',
        JSON.stringify(logoResult || {})
      );

    const created = hydrateBusiness(
      db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(info.lastInsertRowid))
    );
    res.json({ ok: true, business: created, logoResult });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not add Chamber member.' });
  }
});

// Bulk CSV Chamber Import (auto-creates each business's own category!)
app.post('/api/admin/chamber/csv', requireAdmin, upload.single('csv'), async (req, res) => {
  try {
    const rawCsv = req.file
      ? req.file.buffer.toString('utf8')
      : String(req.body?.csvText || '').trim();
    if (!rawCsv) {
      return res.status(400).json({ error: 'Please upload a CSV file or paste CSV rows.' });
    }

    const records = parseCsv(rawCsv, {
      columns: (headers) => headers.map((h) => String(h).trim().toLowerCase().replace(/\s+/g, '_')),
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true,
    });

    const imported = [];
    const skipped = [];
    const createdCategories = new Set();

    for (const row of records) {
      const name = String(row.name || row.business_name || row.company || '').trim();
      const address = String(row.address || row.street_address || '').trim();
      const categoryName = String(row.category || row.industry || 'Local Business').trim();
      const community = String(row.community || row.city || 'Kelowna').trim() || 'Kelowna';
      const phone = String(row.phone || row.telephone || '').trim();
      const website = String(row.website || row.url || '').trim();

      if (!name) {
        skipped.push({ reason: 'Missing business name', row });
        continue;
      }

      const existingCat = db
        .prepare('SELECT id FROM categories WHERE slug = ? OR lower(name) = lower(?)')
        .get(slugify(categoryName), categoryName);
      const cat = ensureCategory(categoryName);
      if (!existingCat) createdCategories.add(cat.name);

      const slug = makeUniqueBusinessSlug(name);
      const coords = estimateCoordinates(address, community, name);

      const info = db
        .prepare(
          `INSERT INTO businesses (
            slug, name, tagline, description, category_slug, community, address, city, province,
            service_areas, lat, lng, phone, website, tier, is_chamber_member, is_claimed, status
          ) VALUES (?, ?, 'Kelowna Chamber of Commerce Member', '', ?, ?, ?, ?, 'BC', ?, ?, ?, ?, ?, 'chamber', 1, 0, 'active')`
        )
        .run(
          slug,
          name,
          cat.slug,
          community,
          address,
          community,
          JSON.stringify([community]),
          coords.lat,
          coords.lng,
          phone,
          website
        );

      imported.push(
        hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(info.lastInsertRowid)))
      );
    }

    res.json({
      ok: true,
      importedCount: imported.length,
      skippedCount: skipped.length,
      newCategories: Array.from(createdCategories),
      imported,
    });
  } catch (err) {
    res.status(400).json({ error: `CSV parse error: ${err.message}` });
  }
});

// Batch Logo Uploader — automatically resizes all uploaded logos to 400x400 WebP and matches them to businesses
app.post('/api/admin/chamber/batch-logos', requireAdmin, upload.array('logos', 50), async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No logo files selected.' });

    const explicitBusinessId = req.body?.businessId ? Number(req.body.businessId) : null;
    const allBusinesses = db.prepare('SELECT id, name, slug FROM businesses').all();
    const results = [];

    for (const file of files) {
      try {
        const processed = await processImage(file.buffer, 'logo');
        let matched = null;

        if (explicitBusinessId && files.length === 1) {
          matched = allBusinesses.find((b) => b.id === explicitBusinessId) || null;
        } else {
          const baseName = slugify(path.parse(file.originalname).name);
          matched =
            allBusinesses.find((b) => b.slug === baseName) ||
            allBusinesses.find((b) => slugify(b.name).includes(baseName) || baseName.includes(slugify(b.name))) ||
            null;
        }

        if (matched) {
          db.prepare(
            `UPDATE businesses SET logo_url = ?, logo_meta = ?, updated_at = datetime('now') WHERE id = ?`
          ).run(processed.url, JSON.stringify(processed), matched.id);
        }

        results.push({
          fileName: file.originalname,
          ok: true,
          matchedBusiness: matched ? { id: matched.id, name: matched.name, slug: matched.slug } : null,
          image: processed,
        });
      } catch (fileErr) {
        results.push({
          fileName: file.originalname,
          ok: false,
          error: fileErr.message,
        });
      }
    }

    res.json({ ok: true, results });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Batch logo upload failed.' });
  }
});

// ---- Community Spotlight Nomination Endpoint ----
app.post('/api/community/nominate', async (req, res) => {
  const { organization, community, submitter_name, submitter_email, website, story } = req.body || {};
  if (!organization || !submitter_name || !submitter_email || !story) {
    return res.status(400).json({ error: 'Organization name, your name, email, and story are required.' });
  }
  const { sendEmail } = require('./mailer');
  const safe = (v) => String(v || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  await sendEmail({
    to: SUPPORT_EMAIL,
    replyTo: String(submitter_email).trim(),
    subject: `[Okanagan Connect Spotlight] Nomination: ${String(organization).trim()}`,
    html: `<h2>New Community Spotlight Nomination</h2>
      <p><strong>Organization / Person:</strong> ${safe(organization)}<br />
      <strong>Community:</strong> ${safe(community || 'Kelowna')}<br />
      <strong>Submitted by:</strong> ${safe(submitter_name)} (${safe(submitter_email)})<br />
      ${website ? `<strong>Website:</strong> ${safe(website)}<br />` : ''}</p>
      <p><strong>Story:</strong></p><p>${safe(story).replace(/\n/g, '<br />')}</p>`,
  }).catch(() => {});

  res.json({
    ok: true,
    message: `Thank you! Your nomination for ${String(organization).trim()} has been sent to our Okanagan Connect team.`,
  });
});

// ---- Serve SPA shell for all frontend routes ----
const INDEX_HTML = path.join(__dirname, '..', 'public', 'index.html');
const PAGE_ROUTES = [
  '/',
  '/businesses',
  '/businesses/:slug',
  '/things-to-do',
  '/community-events',
  '/home-and-living',
  '/community-spotlight',
  '/communities',
  '/communities/:slug',
  '/become-a-partner',
  '/claim/:slug',
  '/portal',
  '/admin',
  '/admin/import',
  '/login',
  '/faqs',
];

for (const route of PAGE_ROUTES) {
  app.get(route, (req, res) => {
    res.sendFile(INDEX_HTML);
  });
}

// Start server when run directly (local/VM), or export Express app for Vercel serverless
if (require.main === module) {
  readyPromise
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Okanagan Connect running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('Failed to start Okanagan Connect:', err);
      process.exit(1);
    });
}

module.exports = app;
