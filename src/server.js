const express = require('express');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const cookieParser = require('cookie-parser');
const { parse: parseCsv } = require('csv-parse/sync');
const {
  OKANAGAN_COMMUNITIES,
  slugify,
  hashPassword,
  verifyPassword,
} = require('./db');
const store = require('./store');
const { processImage, UPLOADS_ROOT } = require('./imageProcessor');
const {
  SUPPORT_EMAIL,
  isResendConfigured,
  sendInquiryEmail,
  sendWelcomeListingEmail,
  sendClaimNotificationEmail,
  sendClaimDecisionEmail,
  sendTestEmail,
  sendEmail,
} = require('./mailer');

const app = express();
const PORT = Number(process.env.PORT || 3456);

const readyPromise = store.initStore().catch((err) => {
  console.error('Database initialization error:', err);
  throw err;
});

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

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

// Health & storage mode check
app.get('/api/health', asyncHandler(async (req, res) => {
  res.json({
    ok: true,
    storageMode: store.getStorageMode(),
    resendConfigured: isResendConfigured(),
  });
}));

// Static assets & SEO crawl endpoints
app.get('/robots.txt', (req, res) => {
  const siteUrl = process.env.SITE_URL || 'https://okanaganconnect.ca';
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /portal\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', asyncHandler(async (req, res) => {
  const siteUrl = (process.env.SITE_URL || 'https://okanaganconnect.ca').replace(/\/+$/, '');
  const staticUrls = [
    '/',
    '/businesses',
    '/things-to-do',
    '/community-events',
    '/home-and-living',
    '/community-spotlight',
    '/communities',
    '/become-a-partner',
    '/faqs',
  ];
  const communityUrls = OKANAGAN_COMMUNITIES.map((c) => `/communities/${c.slug}`);
  const bizRows = await store.listActiveBusinessSlugs();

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
}));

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
async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  await store.createSessionRecord(token, userId, expiresAt);
  res.cookie('og_session', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 14 * 24 * 60 * 60 * 1000,
  });
  return token;
}

async function getAuthUser(req) {
  const token = req.cookies?.og_session;
  if (!token) return null;
  return store.getSessionUser(token);
}

const requireAuth = asyncHandler(async (req, res, next) => {
  const user = await getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
  req.user = user;
  next();
});

const requireAdmin = asyncHandler(async (req, res, next) => {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  req.user = user;
  next();
});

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

// ---- Bootstrap & Public Directory API ----

app.get('/api/bootstrap', asyncHandler(async (req, res) => {
  const user = await getAuthUser(req);
  const payload = await store.getBootstrap(user);
  res.json(payload);
}));

app.get('/api/businesses', asyncHandler(async (req, res) => {
  const { q, category, community, chamber, claimed } = req.query;
  const rows = await store.listBusinesses({ q, category, community, chamber, claimed });
  res.json({ businesses: rows, total: rows.length });
}));

app.get('/api/businesses/:slug', asyncHandler(async (req, res) => {
  const business = await store.getBusinessBySlug(req.params.slug);
  if (!business) return res.status(404).json({ error: 'Business not found.' });

  const related = await store.getRelatedBusinesses(business);
  res.json({ business, related });
}));

app.post('/api/businesses/:slug/inquiries', asyncHandler(async (req, res) => {
  const biz = await store.getBusinessBySlug(req.params.slug);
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

  await store.createInquiry(biz.id, inquiry);
  const emailResult = await sendInquiryEmail({ business: biz, inquiry }).catch(() => ({ sent: false }));

  res.json({
    ok: true,
    emailSent: Boolean(emailResult?.sent),
    message: `Your inquiry has been sent to ${biz.name}.`,
  });
}));

// ---- Auth Routes ----

app.get('/api/auth/me', asyncHandler(async (req, res) => {
  res.json({ user: await getAuthUser(req) });
}));

app.post('/api/auth/register', asyncHandler(async (req, res) => {
  const { full_name, email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!full_name || !cleanEmail || !password || String(password).length < 6) {
    return res
      .status(400)
      .json({ error: 'Full name, valid email, and password (6+ characters) are required.' });
  }
  const existing = await store.findUserByEmail(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
  }
  const createdUser = await store.createUser({
    email: cleanEmail,
    full_name: String(full_name).trim(),
    password_hash: hashPassword(password),
    role: 'partner',
  });
  await createSession(res, createdUser.id);
  res.json({ user: createdUser });
}));

app.post('/api/auth/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = await store.findUserByEmail(cleanEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  await createSession(res, user.id);
  res.json({
    user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
  });
}));

app.post('/api/auth/logout', asyncHandler(async (req, res) => {
  const token = req.cookies?.og_session;
  if (token) await store.deleteSessionRecord(token);
  res.clearCookie('og_session', { path: '/' });
  res.json({ ok: true });
}));

// ---- Automatic Image Resizing Upload API ----

app.post('/api/upload/image', upload.single('file'), asyncHandler(async (req, res) => {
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
}));

// ---- Self-Serve Partner Onboarding & Portal ----

app.post('/api/partner/onboard', asyncHandler(async (req, res) => {
  try {
    let user = await getAuthUser(req);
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
      const existing = await store.findUserByEmail(cleanEmail);
      if (existing) {
        if (!verifyPassword(password, existing.password_hash)) {
          return res.status(409).json({
            error: 'An account with this email already exists. Please sign in or use the matching password.',
          });
        }
        user = existing;
      } else {
        user = await store.createUser({
          email: cleanEmail,
          full_name: fullName,
          password_hash: hashPassword(password),
          role: 'partner',
        });
      }
      await createSession(res, user.id);
    }

    const businessName = String(body.name || '').trim();
    const categoryName = String(body.category || '').trim();
    if (!businessName || !categoryName) {
      return res.status(400).json({ error: 'Business name and category are required.' });
    }

    const tier = ['free', 'basic', 'standard', 'premium'].includes(body.tier)
      ? body.tier
      : 'basic';

    const created = await store.createBusiness({
      owner_user_id: user.id,
      name: businessName,
      tagline: body.tagline,
      description: body.description,
      category: categoryName,
      extra_categories: body.extra_categories,
      community: body.community || 'Kelowna',
      address: body.address,
      service_area_only: Boolean(body.service_area_only),
      service_areas: body.service_areas,
      phone: body.phone,
      email: body.email || user.email,
      website: body.website,
      social_links: body.social_links || {},
      tier,
      is_chamber_member: Boolean(body.is_chamber_member),
      is_featured: tier === 'premium' || Boolean(body.addon_homepage_spotlight),
      is_spotlight: Boolean(body.addon_homepage_spotlight),
      is_claimed: true,
      status: 'active',
      logo_url: body.logo_url || '',
      logo_meta: body.logo_meta || {},
      cover_url: body.cover_url || '',
      cover_thumb_url: body.cover_thumb_url || body.cover_url || '',
      cover_meta: body.cover_meta || {},
      gallery: Array.isArray(body.gallery) ? body.gallery : [],
      promo_offer: body.promo_offer || {},
      cta_buttons: Array.isArray(body.cta_buttons) ? body.cta_buttons : [],
      hours: body.hours || {},
      video_url: body.video_url || '',
    });

    await sendWelcomeListingEmail({ business: created, user }).catch(() => {});
    res.json({
      ok: true,
      business: created,
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not publish listing.' });
  }
}));

app.get('/api/partner/my-listings', requireAuth, asyncHandler(async (req, res) => {
  const data = await store.getPartnerDashboard(req.user);
  res.json(data);
}));

app.put('/api/partner/listings/:id', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await store.getBusinessById(id);
  if (!existing) return res.status(404).json({ error: 'Listing not found.' });
  if (existing.owner_user_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'You do not have permission to edit this listing.' });
  }

  const updated = await store.updatePartnerBusiness(id, existing, req.body || {});
  res.json({ ok: true, business: updated });
}));

// ---- Verified Claim Flow ----

app.post('/api/claim/:slug', asyncHandler(async (req, res) => {
  const biz = await store.getBusinessBySlug(req.params.slug);
  if (!biz) return res.status(404).json({ error: 'Listing not found.' });
  if (biz.is_claimed) {
    return res.status(400).json({ error: 'This business listing has already been claimed.' });
  }

  const { full_name, business_email, password, contact_phone, verification_note, upgrade_tier } = req.body || {};
  let user = await getAuthUser(req);
  const cleanEmail = String(business_email || user?.email || '').trim().toLowerCase();

  if (!cleanEmail) {
    return res.status(400).json({ error: 'Business email is required.' });
  }

  if (!user) {
    if (!full_name || !password || String(password).length < 6) {
      return res.status(400).json({ error: 'Please enter your full name and a 6+ character password.' });
    }
    const existing = await store.findUserByEmail(cleanEmail);
    if (existing) {
      if (!verifyPassword(password, existing.password_hash)) {
        return res.status(409).json({ error: 'Account already exists with this email. Please sign in first.' });
      }
      user = existing;
    } else {
      user = await store.createUser({
        email: cleanEmail,
        full_name: String(full_name).trim(),
        password_hash: hashPassword(password),
        role: 'partner',
      });
    }
    await createSession(res, user.id);
  }

  // Domain-match verification: auto-verify if business email domain matches listed website domain!
  const emailDomain = extractDomain(cleanEmail);
  const websiteDomain = extractDomain(biz.website);
  const freeDomains = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'shaw.ca', 'telus.net']);
  const autoVerified =
    Boolean(websiteDomain && emailDomain && emailDomain === websiteDomain && !freeDomains.has(emailDomain));

  const { status } = await store.createClaimRequest({
    business: biz,
    userId: user.id,
    businessEmail: cleanEmail,
    contactPhone: contact_phone,
    verificationNote: verification_note,
    autoVerified,
    upgradeTier: upgrade_tier,
  });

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
}));

// ---- Admin & Kelowna Chamber of Commerce Bulk Importer ----

app.get('/api/admin/overview', requireAdmin, asyncHandler(async (req, res) => {
  const overview = await store.getAdminOverview();
  res.json({
    ...overview,
    resendConfigured: isResendConfigured(),
    supportEmail: SUPPORT_EMAIL,
  });
}));

app.post('/api/admin/test-email', requireAdmin, asyncHandler(async (req, res) => {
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
}));

app.post('/api/admin/claims/:id/decision', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { decision } = req.body || {};
  if (!['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Invalid decision.' });
  }
  const result = await store.decideClaim(id, decision);
  if (!result) return res.status(404).json({ error: 'Claim request not found.' });

  await sendClaimDecisionEmail({
    businessName: result.businessName,
    claimantEmail: result.claim.business_email,
    decision,
  }).catch(() => {});

  res.json({ ok: true });
}));

app.patch('/api/admin/businesses/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await store.getBusinessById(id);
  if (!existing) return res.status(404).json({ error: 'Business not found.' });

  const updated = await store.adminPatchBusiness(id, existing, req.body || {});
  res.json({ ok: true, business: updated });
}));

app.delete('/api/admin/businesses/:id', requireAdmin, asyncHandler(async (req, res) => {
  await store.deleteBusiness(Number(req.params.id));
  res.json({ ok: true });
}));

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
app.post('/api/admin/chamber/single', requireAdmin, upload.single('logo'), asyncHandler(async (req, res) => {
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

    const created = await store.createBusiness({
      name,
      tagline: 'Kelowna Chamber of Commerce Member',
      description: '',
      category: categoryName,
      community,
      address,
      service_areas: [community],
      phone,
      website,
      tier: 'chamber',
      is_chamber_member: true,
      is_claimed: false,
      status: 'active',
      logo_url: logoResult ? logoResult.url : '',
      logo_meta: logoResult || {},
    });

    res.json({ ok: true, business: created, logoResult });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not add Chamber member.' });
  }
}));

// Bulk CSV Chamber Import (auto-creates each business's own category!)
app.post('/api/admin/chamber/csv', requireAdmin, upload.single('csv'), asyncHandler(async (req, res) => {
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

      const { category: cat, created: isNewCat } = await store.ensureCategory(categoryName);
      if (isNewCat) createdCategories.add(cat.name);

      const created = await store.createBusiness({
        name,
        tagline: 'Kelowna Chamber of Commerce Member',
        description: '',
        category: cat.name,
        community,
        address,
        service_areas: [community],
        phone,
        website,
        tier: 'chamber',
        is_chamber_member: true,
        is_claimed: false,
        status: 'active',
      });
      imported.push(created);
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
}));

// Batch Logo Uploader — automatically resizes all uploaded logos to 400x400 WebP and matches them to businesses
app.post('/api/admin/chamber/batch-logos', requireAdmin, upload.array('logos', 50), asyncHandler(async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No logo files selected.' });

    const explicitBusinessId = req.body?.businessId ? Number(req.body.businessId) : null;
    const allBusinesses = await store.listAllBusinessesMinimal();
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
          await store.updateBusinessLogo(matched.id, processed);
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
}));

// ---- Community Spotlight Nomination Endpoint ----
app.post('/api/community/nominate', asyncHandler(async (req, res) => {
  const { organization, community, submitter_name, submitter_email, website, story } = req.body || {};
  if (!organization || !submitter_name || !submitter_email || !story) {
    return res.status(400).json({ error: 'Organization name, your name, email, and story are required.' });
  }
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
}));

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

// Express JSON error fallback
app.use((err, req, res, next) => {
  console.error('Unhandled route error:', err);
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

// Start server when run directly (local/VM), or export Express app for Vercel serverless
if (require.main === module) {
  readyPromise
    .then(() => {
      app.listen(PORT, '0.0.0.0', () => {
        console.log(`Okanagan Connect running at http://localhost:${PORT} (storage: ${store.getStorageMode()})`);
      });
    })
    .catch((err) => {
      console.error('Failed to start Okanagan Connect:', err);
      process.exit(1);
    });
}

module.exports = app;
