const {
  getDb,
  OKANAGAN_COMMUNITIES,
  slugify,
  hashPassword,
  estimateCoordinates,
  ensureCategory: ensureCategorySqlite,
  makeUniqueBusinessSlug: makeUniqueSlugSqlite,
  hydrateBusiness,
  getSeedBusinesses,
  seedIfEmpty: seedSqliteIfEmpty,
} = require('./db');
const {
  isSupabaseConfigured,
  getSupabase,
  ensureStorageBucket,
} = require('./supabaseClient');

const TIER_RANK = {
  premium: 1,
  standard: 2,
  basic: 3,
  chamber: 4,
  free: 5,
};

const TIER_ORDER_SQL = `
  CASE tier
    WHEN 'premium' THEN 1
    WHEN 'standard' THEN 2
    WHEN 'basic' THEN 3
    WHEN 'chamber' THEN 4
    ELSE 5
  END
`;

let supabaseReady = false;
let supabaseSchemaPending = false;
let initDone = false;

function isMissingTableError(error) {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

function useSupabase() {
  return isSupabaseConfigured() && supabaseReady;
}

function getStorageMode() {
  if (isSupabaseConfigured()) {
    if (supabaseReady) return 'supabase';
    if (supabaseSchemaPending) return 'supabase-needs-schema';
  }
  return 'sqlite';
}

function sortBusinesses(list) {
  return [...list].sort((a, b) => {
    const spotDiff = Number(Boolean(b.is_spotlight)) - Number(Boolean(a.is_spotlight));
    if (spotDiff !== 0) return spotDiff;
    const featDiff = Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));
    if (featDiff !== 0) return featDiff;
    const tierDiff = (TIER_RANK[a.tier] || 5) - (TIER_RANK[b.tier] || 5);
    if (tierDiff !== 0) return tierDiff;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

async function fetchCategoryMapSupabase(sb) {
  const { data, error } = await sb.from('categories').select('id, name, slug').order('name', { ascending: true });
  if (error) throw new Error(error.message);
  const map = new Map();
  for (const c of data || []) {
    map.set(c.slug, c.name);
  }
  return { list: data || [], map };
}

async function ensureCategorySupabase(sb, categoryName) {
  const cleanName = String(categoryName || '').trim() || 'Local Business';
  const slug = slugify(cleanName);

  const { data: bySlug } = await sb.from('categories').select('*').eq('slug', slug).maybeSingle();
  if (bySlug) return { category: bySlug, created: false };

  const { data: byName } = await sb.from('categories').select('*').ilike('name', cleanName).maybeSingle();
  if (byName) return { category: byName, created: false };

  const { data: inserted, error } = await sb
    .from('categories')
    .insert({ name: cleanName, slug })
    .select('*')
    .single();

  if (error) {
    // Handle concurrent insert race gracefully
    const { data: retry } = await sb.from('categories').select('*').eq('slug', slug).maybeSingle();
    if (retry) return { category: retry, created: false };
    throw new Error(error.message);
  }
  return { category: inserted, created: true };
}

async function makeUniqueSlugSupabase(sb, name) {
  const base = slugify(name);
  const { data, error } = await sb.from('businesses').select('slug').ilike('slug', `${base}%`);
  if (error) throw new Error(error.message);
  const taken = new Set((data || []).map((r) => r.slug));
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) {
    counter++;
  }
  return `${base}-${counter}`;
}

async function seedSupabaseIfEmpty(sb) {
  // Ensure default admin & partner accounts exist
  let { data: admin } = await sb
    .from('users')
    .select('*')
    .eq('email', 'admin@okanaganconnect.ca')
    .maybeSingle();

  if (!admin) {
    const { data, error } = await sb
      .from('users')
      .insert({
        email: 'admin@okanaganconnect.ca',
        full_name: 'Okanagan Connect Admin',
        password_hash: hashPassword('Okanagan2026!'),
        role: 'admin',
      })
      .select('*')
      .single();
    if (error && error.code !== '23505') throw new Error(error.message);
    admin = data;
  }

  let { data: partner } = await sb
    .from('users')
    .select('*')
    .eq('email', 'partner@okanaganconnect.ca')
    .maybeSingle();

  if (!partner) {
    const { data, error } = await sb
      .from('users')
      .insert({
        email: 'partner@okanaganconnect.ca',
        full_name: 'Claire Henderson',
        password_hash: hashPassword('Partner2026!'),
        role: 'partner',
      })
      .select('*')
      .single();
    if (error && error.code !== '23505') throw new Error(error.message);
    if (!data) {
      const refetch = await sb
        .from('users')
        .select('*')
        .eq('email', 'partner@okanaganconnect.ca')
        .single();
      partner = refetch.data;
    } else {
      partner = data;
    }
  }

  const { count, error: countErr } = await sb
    .from('businesses')
    .select('id', { count: 'exact', head: true });
  if (countErr) throw new Error(countErr.message);
  if (count && count > 0) return;

  const seedBusinesses = getSeedBusinesses(partner.id);
  for (const b of seedBusinesses) {
    const { category: cat } = await ensureCategorySupabase(sb, b.category);
    const extraCatSlugs = [];
    for (const extra of b.extra_categories || []) {
      const { category: ec } = await ensureCategorySupabase(sb, extra);
      if (ec.slug !== cat.slug) extraCatSlugs.push(ec.slug);
    }
    const slug = await makeUniqueSlugSupabase(sb, b.name);
    const coords = estimateCoordinates(b.address, b.community, b.name);

    const { error: insertErr } = await sb.from('businesses').insert({
      slug,
      owner_user_id: b.owner_user_id,
      name: b.name,
      tagline: b.tagline || '',
      description: b.description || '',
      category_slug: cat.slug,
      extra_categories: extraCatSlugs,
      community: b.community,
      address: b.address || '',
      city: b.community,
      province: 'BC',
      service_area_only: Boolean(b.service_area_only),
      service_areas: b.service_areas || [b.community],
      lat: coords.lat,
      lng: coords.lng,
      phone: b.phone || '',
      email: b.email || '',
      website: b.website || '',
      social_links: b.social_links || {},
      tier: b.tier,
      is_chamber_member: Boolean(b.is_chamber_member),
      is_featured: Boolean(b.is_featured),
      is_spotlight: Boolean(b.is_spotlight),
      is_claimed: Boolean(b.is_claimed),
      status: 'active',
      logo_url: b.logo?.url || '',
      logo_meta: b.logo || {},
      cover_url: b.cover?.url || '',
      cover_thumb_url: b.cover?.thumbUrl || '',
      cover_meta: b.cover?.meta || {},
      gallery: b.gallery || [],
      promo_offer: b.promo_offer || {},
      cta_buttons: b.cta_buttons || [],
      hours: b.hours || {},
      video_url: b.video_url || '',
    });
    if (insertErr && insertErr.code !== '23505') {
      throw new Error(insertErr.message);
    }
  }
}

async function initStore() {
  if (initDone && (!isSupabaseConfigured() || supabaseReady)) return;

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    await ensureStorageBucket();
    const { error: probeError } = await sb.from('businesses').select('id').limit(1);
    if (probeError) {
      if (isMissingTableError(probeError)) {
        supabaseReady = false;
        supabaseSchemaPending = true;
        console.warn(
          'Supabase credentials detected, but schema tables are not created yet. Run supabase/schema.sql in Supabase SQL Editor. Serving temporary SQLite fallback until schema is ready.'
        );
        await seedSqliteIfEmpty();
        initDone = true;
        return;
      }
      throw new Error(`Supabase connection error: ${probeError.message}`);
    }

    await seedSupabaseIfEmpty(sb);
    supabaseReady = true;
    supabaseSchemaPending = false;
    initDone = true;
    return;
  }

  await seedSqliteIfEmpty();
  initDone = true;
}

// Re-probe Supabase automatically if schema was previously pending
async function maybeActivatePendingSupabase() {
  if (isSupabaseConfigured() && supabaseSchemaPending && !supabaseReady) {
    try {
      await initStore();
    } catch {
      // Still pending; continue serving fallback cleanly
    }
  }
}

// ---- Auth & Sessions ----

async function findUserByEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (useSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from('users').select('*').eq('email', cleanEmail).maybeSingle();
    if (error) throw new Error(error.message);
    return data || null;
  }
  const db = getDb();
  return db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) || null;
}

async function createUser({ email, full_name, password_hash, role = 'partner' }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(full_name || '').trim();
  if (useSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('users')
      .insert({ email: cleanEmail, full_name: cleanName, password_hash, role })
      .select('id, email, full_name, role')
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const db = getDb();
  const info = db
    .prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(cleanEmail, cleanName, password_hash, role);
  return { id: Number(info.lastInsertRowid), email: cleanEmail, full_name: cleanName, role };
}

async function createSessionRecord(token, userId, expiresAt) {
  if (useSupabase()) {
    const sb = getSupabase();
    const { error } = await sb
      .from('sessions')
      .insert({ token, user_id: userId, expires_at: expiresAt });
    if (error) throw new Error(error.message);
    return;
  }
  const db = getDb();
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    expiresAt
  );
}

async function getSessionUser(token) {
  if (!token) return null;
  if (useSupabase()) {
    const sb = getSupabase();
    const { data: session } = await sb
      .from('sessions')
      .select('token, user_id, expires_at')
      .eq('token', token)
      .maybeSingle();
    if (!session) return null;
    if (new Date(session.expires_at) < new Date()) {
      await sb.from('sessions').delete().eq('token', token);
      return null;
    }
    const { data: user } = await sb
      .from('users')
      .select('id, email, full_name, role')
      .eq('id', session.user_id)
      .maybeSingle();
    return user || null;
  }
  const db = getDb();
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

async function deleteSessionRecord(token) {
  if (!token) return;
  if (useSupabase()) {
    const sb = getSupabase();
    await sb.from('sessions').delete().eq('token', token);
    return;
  }
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

// ---- Categories ----

async function ensureCategory(categoryName) {
  if (useSupabase()) {
    return ensureCategorySupabase(getSupabase(), categoryName);
  }
  const db = getDb();
  const cleanName = String(categoryName || '').trim() || 'Local Business';
  const existing = db
    .prepare('SELECT id FROM categories WHERE slug = ? OR lower(name) = lower(?)')
    .get(slugify(cleanName), cleanName);
  const cat = ensureCategorySqlite(cleanName);
  return { category: cat, created: !existing };
}

// ---- Public Directory & Bootstrap ----

async function listActiveBusinessSlugs() {
  await maybeActivatePendingSupabase();
  if (useSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('businesses')
      .select('slug, updated_at')
      .eq('status', 'active')
      .order('updated_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  }
  const db = getDb();
  return db
    .prepare("SELECT slug, updated_at FROM businesses WHERE status = 'active' ORDER BY updated_at DESC")
    .all();
}

async function getBootstrap(user) {
  await maybeActivatePendingSupabase();

  if (useSupabase()) {
    const sb = getSupabase();
    const [{ list: allCats, map: catMap }, { data: activeRows, error }] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').eq('status', 'active'),
    ]);
    if (error) throw new Error(error.message);

    const hydrated = (activeRows || []).map((r) => hydrateBusiness(r, catMap));

    // Active category counts
    const catCounts = new Map();
    const commCounts = {};
    let chamberMembers = 0;
    let unclaimedListings = 0;

    for (const b of hydrated) {
      catCounts.set(b.category_slug, (catCounts.get(b.category_slug) || 0) + 1);
      const ck = String(b.community || 'Kelowna').toLowerCase();
      commCounts[ck] = (commCounts[ck] || 0) + 1;
      if (b.is_chamber_member) chamberMembers++;
      if (!b.is_claimed) unclaimedListings++;
    }

    const activeCategories = allCats
      .filter((c) => (catCounts.get(c.slug) || 0) > 0)
      .map((c) => ({ name: c.name, slug: c.slug, count: catCounts.get(c.slug) || 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    const allCategories = allCats.map((c) => ({ name: c.name, slug: c.slug }));

    const communities = OKANAGAN_COMMUNITIES.map((c) => ({
      ...c,
      count: commCounts[c.name.toLowerCase()] || 0,
    }));

    const spotlights = hydrated
      .filter((b) => b.is_spotlight)
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
    const spotlight = spotlights[0] || null;

    const featured = sortBusinesses(hydrated.filter((b) => b.is_featured)).slice(0, 12);

    return {
      user,
      activeCategories,
      allCategories,
      communities,
      spotlight,
      featured,
      storageMode: getStorageMode(),
      stats: {
        totalListings: hydrated.length,
        chamberMembers,
        unclaimedListings,
        activeCategoryCount: activeCategories.length,
      },
    };
  }

  const db = getDb();
  const activeCategories = db
    .prepare(
      `SELECT c.name, c.slug, COUNT(b.id) AS count
       FROM categories c
       JOIN businesses b ON b.category_slug = c.slug AND b.status = 'active'
       GROUP BY c.id
       ORDER BY count DESC, c.name ASC`
    )
    .all();

  const allCategories = db.prepare('SELECT name, slug FROM categories ORDER BY name ASC').all();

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
    .map((r) => hydrateBusiness(r));

  const stats = db
    .prepare(
      `SELECT
        COUNT(*) AS totalListings,
        SUM(CASE WHEN is_chamber_member = 1 THEN 1 ELSE 0 END) AS chamberMembers,
        SUM(CASE WHEN is_claimed = 0 THEN 1 ELSE 0 END) AS unclaimedListings
       FROM businesses WHERE status = 'active'`
    )
    .get();

  return {
    user,
    activeCategories,
    allCategories,
    communities,
    spotlight: hydrateBusiness(spotlight),
    featured,
    storageMode: getStorageMode(),
    stats: {
      totalListings: stats.totalListings || 0,
      chamberMembers: stats.chamberMembers || 0,
      unclaimedListings: stats.unclaimedListings || 0,
      activeCategoryCount: activeCategories.length,
    },
  };
}

async function listBusinesses({ q, category, community, chamber, claimed } = {}) {
  await maybeActivatePendingSupabase();

  if (useSupabase()) {
    const sb = getSupabase();
    const [{ map: catMap }, { data: rows, error }] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').eq('status', 'active'),
    ]);
    if (error) throw new Error(error.message);

    let list = (rows || []).map((r) => hydrateBusiness(r, catMap));

    if (q && String(q).trim()) {
      const needle = String(q).trim().toLowerCase();
      list = list.filter((b) =>
        [b.name, b.tagline, b.description, b.address, b.category_slug, b.category_name]
          .some((field) => String(field || '').toLowerCase().includes(needle))
      );
    }
    if (category && category !== 'all') {
      const target = String(category);
      list = list.filter(
        (b) => b.category_slug === target || (Array.isArray(b.extra_categories) && b.extra_categories.includes(target))
      );
    }
    if (community && community !== 'all') {
      const targetComm = String(community).toLowerCase();
      list = list.filter((b) => String(b.community || '').toLowerCase() === targetComm);
    }
    if (chamber === '1' || chamber === 'true') {
      list = list.filter((b) => b.is_chamber_member);
    }
    if (claimed === '0') {
      list = list.filter((b) => !b.is_claimed);
    }

    return sortBusinesses(list);
  }

  const db = getDb();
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

  return db
    .prepare(
      `SELECT * FROM businesses
       WHERE ${where.join(' AND ')}
       ORDER BY is_spotlight DESC, is_featured DESC, ${TIER_ORDER_SQL}, name ASC`
    )
    .all(...params)
    .map((r) => hydrateBusiness(r));
}

async function getBusinessBySlug(slug) {
  await maybeActivatePendingSupabase();

  if (useSupabase()) {
    const sb = getSupabase();
    const [{ map: catMap }, { data: row, error }] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').eq('slug', slug).maybeSingle(),
    ]);
    if (error) throw new Error(error.message);
    return row ? hydrateBusiness(row, catMap) : null;
  }

  const db = getDb();
  const row = db.prepare('SELECT * FROM businesses WHERE slug = ?').get(slug);
  return row ? hydrateBusiness(row) : null;
}

async function getBusinessById(id) {
  if (useSupabase()) {
    const sb = getSupabase();
    const [{ map: catMap }, { data: row, error }] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').eq('id', Number(id)).maybeSingle(),
    ]);
    if (error) throw new Error(error.message);
    return row ? hydrateBusiness(row, catMap) : null;
  }

  const db = getDb();
  const row = db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(id));
  return row ? hydrateBusiness(row) : null;
}

async function getRelatedBusinesses(business) {
  if (!business) return [];
  if (useSupabase()) {
    const sb = getSupabase();
    const [{ map: catMap }, { data: rows, error }] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').eq('status', 'active').neq('id', business.id),
    ]);
    if (error) throw new Error(error.message);

    const candidates = (rows || [])
      .filter((r) => r.category_slug === business.category_slug || r.community === business.community)
      .map((r) => hydrateBusiness(r, catMap));

    candidates.sort((a, b) => {
      const sameCatDiff =
        Number(b.category_slug === business.category_slug) -
        Number(a.category_slug === business.category_slug);
      if (sameCatDiff !== 0) return sameCatDiff;
      const featDiff = Number(b.is_featured) - Number(a.is_featured);
      if (featDiff !== 0) return featDiff;
      return (TIER_RANK[a.tier] || 5) - (TIER_RANK[b.tier] || 5);
    });
    return candidates.slice(0, 3);
  }

  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM businesses
       WHERE status = 'active' AND id != ? AND (category_slug = ? OR community = ?)
       ORDER BY (category_slug = ?) DESC, is_featured DESC, ${TIER_ORDER_SQL}
       LIMIT 3`
    )
    .all(business.id, business.category_slug, business.community, business.category_slug)
    .map((r) => hydrateBusiness(r));
}

async function createInquiry(businessId, inquiry) {
  if (useSupabase()) {
    const sb = getSupabase();
    const { error } = await sb.from('inquiries').insert({
      business_id: Number(businessId),
      sender_name: inquiry.sender_name,
      sender_email: inquiry.sender_email,
      sender_phone: inquiry.sender_phone || '',
      message: inquiry.message,
    });
    if (error) throw new Error(error.message);
    return;
  }

  const db = getDb();
  db.prepare(
    'INSERT INTO inquiries (business_id, sender_name, sender_email, sender_phone, message) VALUES (?, ?, ?, ?, ?)'
  ).run(businessId, inquiry.sender_name, inquiry.sender_email, inquiry.sender_phone || '', inquiry.message);
}

// ---- Business CRUD ----

async function createBusiness(payload) {
  const { category: cat } = await ensureCategory(payload.category || 'Local Business');
  const extraCatSlugs = [];
  if (Array.isArray(payload.extra_categories)) {
    for (const c of payload.extra_categories) {
      const clean = String(c || '').trim();
      if (!clean) continue;
      const { category: ec } = await ensureCategory(clean);
      if (ec.slug !== cat.slug && !extraCatSlugs.includes(ec.slug)) {
        extraCatSlugs.push(ec.slug);
      }
    }
  }

  const community = String(payload.community || 'Kelowna').trim() || 'Kelowna';
  const address = String(payload.address || '').trim();
  const coords = estimateCoordinates(address, community, payload.name);
  const serviceAreas =
    Array.isArray(payload.service_areas) && payload.service_areas.length
      ? payload.service_areas
      : [community];

  if (useSupabase()) {
    const sb = getSupabase();
    const slug = await makeUniqueSlugSupabase(sb, payload.name);
    const { data, error } = await sb
      .from('businesses')
      .insert({
        slug,
        owner_user_id: payload.owner_user_id || null,
        name: payload.name,
        tagline: String(payload.tagline || '').trim(),
        description: String(payload.description || '').trim(),
        category_slug: cat.slug,
        extra_categories: extraCatSlugs,
        community,
        address,
        city: community,
        province: 'BC',
        service_area_only: Boolean(payload.service_area_only),
        service_areas: serviceAreas,
        lat: coords.lat,
        lng: coords.lng,
        phone: String(payload.phone || '').trim(),
        email: String(payload.email || '').trim(),
        website: String(payload.website || '').trim(),
        social_links: payload.social_links || {},
        tier: payload.tier || 'basic',
        is_chamber_member: Boolean(payload.is_chamber_member),
        is_featured: Boolean(payload.is_featured),
        is_spotlight: Boolean(payload.is_spotlight),
        is_claimed: payload.is_claimed !== undefined ? Boolean(payload.is_claimed) : true,
        status: payload.status || 'active',
        logo_url: String(payload.logo_url || ''),
        logo_meta: payload.logo_meta || {},
        cover_url: String(payload.cover_url || ''),
        cover_thumb_url: String(payload.cover_thumb_url || payload.cover_url || ''),
        cover_meta: payload.cover_meta || {},
        gallery: Array.isArray(payload.gallery) ? payload.gallery : [],
        promo_offer: payload.promo_offer || {},
        cta_buttons: Array.isArray(payload.cta_buttons) ? payload.cta_buttons : [],
        hours: payload.hours || {},
        video_url: String(payload.video_url || '').trim(),
      })
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return hydrateBusiness(data, { [cat.slug]: cat.name });
  }

  const db = getDb();
  const slug = makeUniqueSlugSqlite(payload.name);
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
        ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?
      )`
    )
    .run(
      slug,
      payload.owner_user_id || null,
      payload.name,
      String(payload.tagline || '').trim(),
      String(payload.description || '').trim(),
      cat.slug,
      JSON.stringify(extraCatSlugs),
      community,
      address,
      community,
      payload.service_area_only ? 1 : 0,
      JSON.stringify(serviceAreas),
      coords.lat,
      coords.lng,
      String(payload.phone || '').trim(),
      String(payload.email || '').trim(),
      String(payload.website || '').trim(),
      JSON.stringify(payload.social_links || {}),
      payload.tier || 'basic',
      payload.is_chamber_member ? 1 : 0,
      payload.is_featured ? 1 : 0,
      payload.is_spotlight ? 1 : 0,
      payload.is_claimed !== undefined ? (payload.is_claimed ? 1 : 0) : 1,
      payload.status || 'active',
      String(payload.logo_url || ''),
      JSON.stringify(payload.logo_meta || {}),
      String(payload.cover_url || ''),
      String(payload.cover_thumb_url || payload.cover_url || ''),
      JSON.stringify(payload.cover_meta || {}),
      JSON.stringify(Array.isArray(payload.gallery) ? payload.gallery : []),
      JSON.stringify(payload.promo_offer || {}),
      JSON.stringify(Array.isArray(payload.cta_buttons) ? payload.cta_buttons : []),
      JSON.stringify(payload.hours || {}),
      String(payload.video_url || '').trim()
    );

  return hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(info.lastInsertRowid)));
}

async function updatePartnerBusiness(id, existing, b) {
  const catSlug = b.category ? (await ensureCategory(b.category)).category.slug : existing.category_slug;
  const community =
    b.community !== undefined ? String(b.community).trim() || 'Kelowna' : existing.community;
  const address = b.address !== undefined ? String(b.address).trim() : existing.address;
  const coords =
    address !== existing.address || community !== existing.community
      ? estimateCoordinates(address, community, b.name || existing.name)
      : { lat: existing.lat, lng: existing.lng };

  const tier = ['free', 'chamber', 'basic', 'standard', 'premium'].includes(b.tier)
    ? b.tier
    : existing.tier;

  const updatedFields = {
    name: b.name !== undefined ? String(b.name).trim() : existing.name,
    tagline: b.tagline !== undefined ? String(b.tagline).trim() : existing.tagline,
    description: b.description !== undefined ? String(b.description).trim() : existing.description,
    category_slug: catSlug,
    community,
    address,
    city: community,
    service_area_only:
      b.service_area_only !== undefined ? Boolean(b.service_area_only) : Boolean(existing.service_area_only),
    service_areas: b.service_areas !== undefined ? b.service_areas : existing.service_areas,
    lat: coords.lat,
    lng: coords.lng,
    phone: b.phone !== undefined ? String(b.phone).trim() : existing.phone,
    email: b.email !== undefined ? String(b.email).trim() : existing.email,
    website: b.website !== undefined ? String(b.website).trim() : existing.website,
    tier,
    is_featured: tier === 'premium' ? true : Boolean(existing.is_featured),
    logo_url: b.logo_url !== undefined ? String(b.logo_url) : existing.logo_url,
    logo_meta: b.logo_meta !== undefined ? b.logo_meta : existing.logo_meta,
    cover_url: b.cover_url !== undefined ? String(b.cover_url) : existing.cover_url,
    cover_thumb_url:
      b.cover_thumb_url !== undefined ? String(b.cover_thumb_url) : existing.cover_thumb_url,
    cover_meta: b.cover_meta !== undefined ? b.cover_meta : existing.cover_meta,
    gallery: b.gallery !== undefined ? b.gallery : existing.gallery,
    promo_offer: b.promo_offer !== undefined ? b.promo_offer : existing.promo_offer,
    cta_buttons: b.cta_buttons !== undefined ? b.cta_buttons : existing.cta_buttons,
    hours: b.hours !== undefined ? b.hours : existing.hours,
    video_url: b.video_url !== undefined ? String(b.video_url).trim() : existing.video_url,
    updated_at: new Date().toISOString(),
  };

  if (useSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb
      .from('businesses')
      .update(updatedFields)
      .eq('id', Number(id))
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    const { map: catMap } = await fetchCategoryMapSupabase(sb);
    return hydrateBusiness(data, catMap);
  }

  const db = getDb();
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
    updatedFields.name,
    updatedFields.tagline,
    updatedFields.description,
    updatedFields.category_slug,
    updatedFields.community,
    updatedFields.address,
    updatedFields.city,
    updatedFields.service_area_only ? 1 : 0,
    JSON.stringify(updatedFields.service_areas),
    updatedFields.lat,
    updatedFields.lng,
    updatedFields.phone,
    updatedFields.email,
    updatedFields.website,
    updatedFields.tier,
    updatedFields.is_featured ? 1 : 0,
    updatedFields.logo_url,
    JSON.stringify(updatedFields.logo_meta),
    updatedFields.cover_url,
    updatedFields.cover_thumb_url,
    JSON.stringify(updatedFields.cover_meta),
    JSON.stringify(updatedFields.gallery),
    JSON.stringify(updatedFields.promo_offer),
    JSON.stringify(updatedFields.cta_buttons),
    JSON.stringify(updatedFields.hours),
    updatedFields.video_url,
    Number(id)
  );
  return hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(id)));
}

async function adminPatchBusiness(id, existing, { is_featured, is_spotlight, status, tier, category }) {
  const catSlug = category ? (await ensureCategory(category)).category.slug : existing.category_slug;
  const nextFeatured = is_featured !== undefined ? Boolean(is_featured) : Boolean(existing.is_featured);
  const nextSpotlight =
    is_spotlight !== undefined ? Boolean(is_spotlight) : Boolean(existing.is_spotlight);
  const nextStatus = status || existing.status;
  const nextTier = tier || existing.tier;

  if (useSupabase()) {
    const sb = getSupabase();
    if (is_spotlight === true) {
      await sb.from('businesses').update({ is_spotlight: false }).eq('is_spotlight', true);
    }
    const { data, error } = await sb
      .from('businesses')
      .update({
        is_featured: nextFeatured,
        is_spotlight: nextSpotlight,
        status: nextStatus,
        tier: nextTier,
        category_slug: catSlug,
        updated_at: new Date().toISOString(),
      })
      .eq('id', Number(id))
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    const { map: catMap } = await fetchCategoryMapSupabase(sb);
    return hydrateBusiness(data, catMap);
  }

  const db = getDb();
  if (is_spotlight === true) {
    db.prepare('UPDATE businesses SET is_spotlight = 0').run();
  }
  db.prepare(
    `UPDATE businesses SET
      is_featured = ?, is_spotlight = ?, status = ?, tier = ?, category_slug = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextFeatured ? 1 : 0, nextSpotlight ? 1 : 0, nextStatus, nextTier, catSlug, Number(id));
  return hydrateBusiness(db.prepare('SELECT * FROM businesses WHERE id = ?').get(Number(id)));
}

async function deleteBusiness(id) {
  if (useSupabase()) {
    const sb = getSupabase();
    const { error } = await sb.from('businesses').delete().eq('id', Number(id));
    if (error) throw new Error(error.message);
    return;
  }
  const db = getDb();
  db.prepare('DELETE FROM businesses WHERE id = ?').run(Number(id));
}

// ---- Partner Dashboard & Claims ----

async function getPartnerDashboard(user) {
  if (useSupabase()) {
    const sb = getSupabase();
    const [{ map: catMap }, bizRes] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      user.role === 'admin'
        ? sb.from('businesses').select('*').order('updated_at', { ascending: false })
        : sb
            .from('businesses')
            .select('*')
            .eq('owner_user_id', user.id)
            .order('updated_at', { ascending: false }),
    ]);
    if (bizRes.error) throw new Error(bizRes.error.message);

    const listings = (bizRes.data || []).map((r) => hydrateBusiness(r, catMap));
    const bizMap = new Map(listings.map((b) => [b.id, b]));
    const ids = listings.map((b) => b.id);

    let inquiries = [];
    if (ids.length > 0) {
      const { data: inqRows, error: inqErr } = await sb
        .from('inquiries')
        .select('*')
        .in('business_id', ids)
        .order('created_at', { ascending: false })
        .limit(50);
      if (inqErr) throw new Error(inqErr.message);
      inquiries = (inqRows || []).map((i) => ({
        ...i,
        business_name: bizMap.get(i.business_id)?.name || '',
        business_slug: bizMap.get(i.business_id)?.slug || '',
      }));
    }

    const { data: claimRows, error: claimErr } = await sb
      .from('claim_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (claimErr) throw new Error(claimErr.message);

    const claimBizIds = [...new Set((claimRows || []).map((c) => c.business_id))];
    const claimBizMap = new Map();
    if (claimBizIds.length > 0) {
      const { data: cbRows } = await sb.from('businesses').select('id, name, slug').in('id', claimBizIds);
      for (const b of cbRows || []) claimBizMap.set(b.id, b);
    }

    const claims = (claimRows || []).map((c) => ({
      ...c,
      business_name: claimBizMap.get(c.business_id)?.name || '',
      business_slug: claimBizMap.get(c.business_id)?.slug || '',
    }));

    return { listings, inquiries, claims };
  }

  const db = getDb();
  const rows =
    user.role === 'admin'
      ? db.prepare('SELECT * FROM businesses ORDER BY updated_at DESC').all()
      : db
          .prepare('SELECT * FROM businesses WHERE owner_user_id = ? ORDER BY updated_at DESC')
          .all(user.id);

  const listings = rows.map((r) => hydrateBusiness(r));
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
    .all(user.id);

  return { listings, inquiries, claims };
}

async function createClaimRequest({
  business,
  userId,
  businessEmail,
  contactPhone,
  verificationNote,
  autoVerified,
  upgradeTier,
}) {
  const status = autoVerified ? 'approved' : 'pending';

  if (useSupabase()) {
    const sb = getSupabase();
    const { error } = await sb.from('claim_requests').insert({
      business_id: business.id,
      user_id: userId,
      business_email: businessEmail,
      contact_phone: String(contactPhone || '').trim(),
      verification_note: String(verificationNote || '').trim(),
      auto_verified: Boolean(autoVerified),
      status,
    });
    if (error) throw new Error(error.message);

    if (autoVerified) {
      const nextTier = ['basic', 'standard', 'premium'].includes(upgradeTier) ? upgradeTier : 'basic';
      const patch = {
        owner_user_id: userId,
        is_claimed: true,
        tier: nextTier,
        updated_at: new Date().toISOString(),
      };
      if (!business.email) patch.email = businessEmail;
      await sb.from('businesses').update(patch).eq('id', business.id);
    }
    return { status };
  }

  const db = getDb();
  db.prepare(
    `INSERT INTO claim_requests (business_id, user_id, business_email, contact_phone, verification_note, auto_verified, status)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    business.id,
    userId,
    businessEmail,
    String(contactPhone || '').trim(),
    String(verificationNote || '').trim(),
    autoVerified ? 1 : 0,
    status
  );

  if (autoVerified) {
    const nextTier = ['basic', 'standard', 'premium'].includes(upgradeTier) ? upgradeTier : 'basic';
    db.prepare(
      `UPDATE businesses SET owner_user_id = ?, is_claimed = 1, tier = ?, email = COALESCE(NULLIF(email,''), ?), updated_at = datetime('now') WHERE id = ?`
    ).run(userId, nextTier, businessEmail, business.id);
  }
  return { status };
}

// ---- Admin Console & Chamber Importer ----

async function getAdminOverview() {
  await maybeActivatePendingSupabase();

  if (useSupabase()) {
    const sb = getSupabase();
    const [{ list: allCats, map: catMap }, bizRes, claimRes, userRes] = await Promise.all([
      fetchCategoryMapSupabase(sb),
      sb.from('businesses').select('*').order('created_at', { ascending: false }),
      sb.from('claim_requests').select('*').order('created_at', { ascending: false }),
      sb.from('users').select('id, full_name'),
    ]);
    if (bizRes.error) throw new Error(bizRes.error.message);
    if (claimRes.error) throw new Error(claimRes.error.message);

    const businesses = (bizRes.data || []).map((r) => hydrateBusiness(r, catMap));
    const bizMap = new Map(businesses.map((b) => [b.id, b]));
    const userMap = new Map((userRes.data || []).map((u) => [u.id, u.full_name]));

    const claims = (claimRes.data || [])
      .map((c) => {
        const b = bizMap.get(c.business_id);
        return {
          ...c,
          business_name: b?.name || '',
          business_slug: b?.slug || '',
          business_website: b?.website || '',
          claimant_name: userMap.get(c.user_id) || '',
        };
      })
      .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));

    const activeCounts = new Map();
    for (const b of businesses) {
      if (b.status === 'active') {
        activeCounts.set(b.category_slug, (activeCounts.get(b.category_slug) || 0) + 1);
      }
    }

    const categories = allCats
      .map((c) => ({ id: c.id, name: c.name, slug: c.slug, count: activeCounts.get(c.slug) || 0 }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return { businesses, claims, categories, storageMode: getStorageMode() };
  }

  const db = getDb();
  const businesses = db
    .prepare('SELECT * FROM businesses ORDER BY created_at DESC')
    .all()
    .map((r) => hydrateBusiness(r));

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

  return { businesses, claims, categories, storageMode: getStorageMode() };
}

async function decideClaim(id, decision) {
  if (useSupabase()) {
    const sb = getSupabase();
    const { data: claim } = await sb
      .from('claim_requests')
      .select('*')
      .eq('id', Number(id))
      .maybeSingle();
    if (!claim) return null;

    const { data: biz } = await sb
      .from('businesses')
      .select('id, name, email')
      .eq('id', claim.business_id)
      .maybeSingle();

    await sb.from('claim_requests').update({ status: decision }).eq('id', Number(id));
    if (decision === 'approved' && biz) {
      const patch = {
        owner_user_id: claim.user_id,
        is_claimed: true,
        updated_at: new Date().toISOString(),
      };
      if (!biz.email) patch.email = claim.business_email;
      await sb.from('businesses').update(patch).eq('id', claim.business_id);
    }
    return { claim, businessName: biz ? biz.name : 'Your Business' };
  }

  const db = getDb();
  const claim = db.prepare('SELECT * FROM claim_requests WHERE id = ?').get(Number(id));
  if (!claim) return null;
  const biz = db.prepare('SELECT name FROM businesses WHERE id = ?').get(claim.business_id);

  db.prepare('UPDATE claim_requests SET status = ? WHERE id = ?').run(decision, Number(id));
  if (decision === 'approved') {
    db.prepare(
      `UPDATE businesses SET owner_user_id = ?, is_claimed = 1, email = COALESCE(NULLIF(email,''), ?), updated_at = datetime('now') WHERE id = ?`
    ).run(claim.user_id, claim.business_email, claim.business_id);
  }
  return { claim, businessName: biz ? biz.name : 'Your Business' };
}

async function listAllBusinessesMinimal() {
  if (useSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from('businesses').select('id, name, slug');
    if (error) throw new Error(error.message);
    return data || [];
  }
  const db = getDb();
  return db.prepare('SELECT id, name, slug FROM businesses').all();
}

async function updateBusinessLogo(businessId, processed) {
  if (useSupabase()) {
    const sb = getSupabase();
    const { error } = await sb
      .from('businesses')
      .update({
        logo_url: processed.url,
        logo_meta: processed,
        updated_at: new Date().toISOString(),
      })
      .eq('id', Number(businessId));
    if (error) throw new Error(error.message);
    return;
  }
  const db = getDb();
  db.prepare(
    `UPDATE businesses SET logo_url = ?, logo_meta = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(processed.url, JSON.stringify(processed), Number(businessId));
}

module.exports = {
  initStore,
  getStorageMode,
  findUserByEmail,
  createUser,
  createSessionRecord,
  getSessionUser,
  deleteSessionRecord,
  ensureCategory,
  listActiveBusinessSlugs,
  getBootstrap,
  listBusinesses,
  getBusinessBySlug,
  getBusinessById,
  getRelatedBusinesses,
  createInquiry,
  createBusiness,
  updatePartnerBusiness,
  adminPatchBusiness,
  deleteBusiness,
  getPartnerDashboard,
  createClaimRequest,
  getAdminOverview,
  decideClaim,
  listAllBusinessesMinimal,
  updateBusinessLogo,
};
