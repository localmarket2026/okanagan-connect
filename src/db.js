const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { processImage, createSeedLogo } = require('./imageProcessor');

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'okanagan-connect-data')
  : path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'okanagan-connect.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');

const OKANAGAN_COMMUNITIES = [
  {
    name: 'Kelowna',
    slug: 'kelowna',
    region: 'Central Okanagan',
    lat: 49.888,
    lng: -119.496,
    primary: true,
    tagline: 'Lakeside commerce, culinary culture, wineries, and thriving local trades in the heart of the Okanagan.',
    highlights: ['Downtown Bernard Ave & Waterfront', 'South Pandosy & Mission', 'Landmark District & Midtown', 'Kelowna Chamber of Commerce Hub'],
    heroImage: '/images/kelowna-waterfront.jpg',
  },
  {
    name: 'West Kelowna',
    slug: 'west-kelowna',
    region: 'Central Okanagan',
    lat: 49.8625,
    lng: -119.5833,
    primary: false,
    tagline: 'Westside Wine Trail estates, lakeside neighbourhoods, and growing commercial corridors.',
    highlights: ['Westside Wine Trail', 'Westbank Town Centre', 'Shannon Lake & Lakeview Heights'],
    heroImage: '/images/okanagan-vineyard.jpg',
  },
  {
    name: 'Lake Country',
    slug: 'lake-country',
    region: 'Central Okanagan',
    lat: 50.0566,
    lng: -119.4105,
    primary: false,
    tagline: 'Four scenic lakes, orchard benches, and vibrant small-town businesses just north of Kelowna.',
    highlights: ['Scenic Sip Wine Trail', 'Wood Lake & Kalamalka Lake', 'Winfield Town Centre'],
    heroImage: '/images/kelowna-lake-hero.jpg',
  },
  {
    name: 'Peachland',
    slug: 'peachland',
    region: 'Central Okanagan',
    lat: 49.7736,
    lng: -119.7369,
    primary: false,
    tagline: 'Charming Beach Avenue waterfront shops, marinas, and hillside homes along Okanagan Lake.',
    highlights: ['Beach Avenue Boardwalk', 'Waterfront Dining & Shops', 'Hardy Falls & Trails'],
    heroImage: '/images/kelowna-lake-hero.jpg',
  },
  {
    name: 'Vernon',
    slug: 'vernon',
    region: 'North Okanagan',
    lat: 50.267,
    lng: -119.272,
    primary: false,
    tagline: 'Gateway to the North Okanagan surrounded by Kalamalka, Okanagan, and Swan lakes.',
    highlights: ['Downtown 30th Avenue', 'Kalamalka Lake Provincial Park', 'SilverStar Mountain Corridor'],
    heroImage: '/images/kelowna-home.jpg',
  },
  {
    name: 'Penticton',
    slug: 'penticton',
    region: 'South Okanagan',
    lat: 49.4991,
    lng: -119.5937,
    primary: false,
    tagline: 'Nestled between Okanagan and Skaha lakes with Naramata Bench wineries and craft breweries.',
    highlights: ['Naramata Bench', 'Lakeshore Drive & Marina', 'Main Street Merchants'],
    heroImage: '/images/okanagan-vineyard.jpg',
  },
  {
    name: 'Summerland',
    slug: 'summerland',
    region: 'South Okanagan',
    lat: 49.6007,
    lng: -119.6778,
    primary: false,
    tagline: 'Orchards, artisan cideries, Bottleneck Drive wineries, and family-owned shops.',
    highlights: ['Bottleneck Drive', 'Giant’s Head Mountain', 'Downtown Victoria Road'],
    heroImage: '/images/okanagan-vineyard.jpg',
  },
  {
    name: 'Oliver',
    slug: 'oliver',
    region: 'South Okanagan',
    lat: 49.1823,
    lng: -119.5504,
    primary: false,
    tagline: 'Wine Capital of Canada with Golden Mile Bench estates and agricultural enterprises.',
    highlights: ['Golden Mile Bench', 'Black Sage Road', 'District Wine Village'],
    heroImage: '/images/okanagan-vineyard.jpg',
  },
  {
    name: 'Osoyoos',
    slug: 'osoyoos',
    region: 'South Okanagan',
    lat: 49.0323,
    lng: -119.4682,
    primary: false,
    tagline: 'Warmest lake in Canada, desert vineyards, and year-round hospitality businesses.',
    highlights: ['Osoyoos Lake Waterfront', 'Nk’Mip & Bench Wineries', 'Main Street Resort Corridor'],
    heroImage: '/images/kelowna-lake-hero.jpg',
  },
];

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(hash, 'hex'));
}

function estimateCoordinates(address = '', community = 'Kelowna', seedStr = '') {
  const addr = String(address).toLowerCase();
  const comm = OKANAGAN_COMMUNITIES.find(
    (c) => c.name.toLowerCase() === String(community).toLowerCase()
  ) || OKANAGAN_COMMUNITIES[0];

  let lat = comm.lat;
  let lng = comm.lng;

  if (comm.slug === 'kelowna') {
    if (addr.includes('bernard') || addr.includes('water st') || addr.includes('ellis') || addr.includes('lawrence')) {
      lat = 49.8866; lng = -119.4938;
    } else if (addr.includes('pandosy') || addr.includes('klo') || addr.includes('mission') || addr.includes('lakeshore')) {
      lat = 49.8589; lng = -119.4882;
    } else if (addr.includes('landmark') || addr.includes('dickson') || addr.includes('dayton') || addr.includes('harvey')) {
      lat = 49.8808; lng = -119.4614;
    } else if (addr.includes('rutland') || addr.includes('highway 33') || addr.includes('hwy 33')) {
      lat = 49.8895; lng = -119.3894;
    } else if (addr.includes('glenmore') || addr.includes('kane')) {
      lat = 49.9142; lng = -119.4694;
    } else if (addr.includes('enterprise') || addr.includes('spall') || addr.includes('springfield')) {
      lat = 49.8819; lng = -119.4426;
    } else if (addr.includes('clement') || addr.includes('richter') || addr.includes('gordon')) {
      lat = 49.8935; lng = -119.4822;
    }
  }

  // Deterministic small jitter so markers never stack identically on top of each other
  const digest = crypto.createHash('md5').update(`${seedStr}|${address}|${community}`).digest();
  const jitterLat = ((digest[0] / 255) - 0.5) * 0.011;
  const jitterLng = ((digest[1] / 255) - 0.5) * 0.015;
  return {
    lat: Number((lat + jitterLat).toFixed(5)),
    lng: Number((lng + jitterLng).toFixed(5)),
  };
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'partner',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS businesses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      owner_user_id INTEGER,
      name TEXT NOT NULL,
      tagline TEXT DEFAULT '',
      description TEXT DEFAULT '',
      category_slug TEXT NOT NULL,
      extra_categories TEXT DEFAULT '[]',
      community TEXT NOT NULL DEFAULT 'Kelowna',
      address TEXT DEFAULT '',
      city TEXT NOT NULL DEFAULT 'Kelowna',
      province TEXT NOT NULL DEFAULT 'BC',
      postal_code TEXT DEFAULT '',
      service_area_only INTEGER NOT NULL DEFAULT 0,
      service_areas TEXT DEFAULT '["Kelowna"]',
      lat REAL,
      lng REAL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      website TEXT DEFAULT '',
      social_links TEXT DEFAULT '{}',
      tier TEXT NOT NULL DEFAULT 'chamber',
      is_chamber_member INTEGER NOT NULL DEFAULT 0,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_spotlight INTEGER NOT NULL DEFAULT 0,
      is_claimed INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      logo_url TEXT DEFAULT '',
      logo_meta TEXT DEFAULT '{}',
      cover_url TEXT DEFAULT '',
      cover_thumb_url TEXT DEFAULT '',
      cover_meta TEXT DEFAULT '{}',
      gallery TEXT DEFAULT '[]',
      promo_offer TEXT DEFAULT '{}',
      cta_buttons TEXT DEFAULT '[]',
      hours TEXT DEFAULT '{}',
      video_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS claim_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      business_email TEXT NOT NULL,
      contact_phone TEXT DEFAULT '',
      verification_note TEXT DEFAULT '',
      auto_verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id INTEGER NOT NULL,
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL,
      sender_phone TEXT DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE
    );
  `);
}

function ensureCategory(categoryName) {
  const cleanName = String(categoryName || '').trim();
  if (!cleanName) {
    return ensureCategory('Local Business');
  }
  const slug = slugify(cleanName);
  const existing = db.prepare('SELECT * FROM categories WHERE slug = ? OR lower(name) = lower(?)').get(slug, cleanName);
  if (existing) return existing;

  db.prepare('INSERT INTO categories (name, slug) VALUES (?, ?)').run(cleanName, slug);
  return db.prepare('SELECT * FROM categories WHERE slug = ?').get(slug);
}

function makeUniqueBusinessSlug(name) {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (db.prepare('SELECT 1 FROM businesses WHERE slug = ?').get(candidate)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

function safeJson(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch {
    return fallback;
  }
}

function hydrateBusiness(row) {
  if (!row) return null;
  const cat = db.prepare('SELECT name, slug FROM categories WHERE slug = ?').get(row.category_slug);
  return {
    ...row,
    category_name: cat ? cat.name : row.category_slug,
    extra_categories: safeJson(row.extra_categories, []),
    service_areas: safeJson(row.service_areas, ['Kelowna']),
    social_links: safeJson(row.social_links, {}),
    logo_meta: safeJson(row.logo_meta, {}),
    cover_meta: safeJson(row.cover_meta, {}),
    gallery: safeJson(row.gallery, []),
    promo_offer: safeJson(row.promo_offer, {}),
    cta_buttons: safeJson(row.cta_buttons, []),
    hours: safeJson(row.hours, {}),
    is_chamber_member: Boolean(row.is_chamber_member),
    is_featured: Boolean(row.is_featured),
    is_spotlight: Boolean(row.is_spotlight),
    is_claimed: Boolean(row.is_claimed),
    service_area_only: Boolean(row.service_area_only),
  };
}

const DEFAULT_HOURS = {
  Monday: '8:30 AM – 5:00 PM',
  Tuesday: '8:30 AM – 5:00 PM',
  Wednesday: '8:30 AM – 5:00 PM',
  Thursday: '8:30 AM – 5:00 PM',
  Friday: '8:30 AM – 5:00 PM',
  Saturday: '9:00 AM – 3:00 PM',
  Sunday: 'Closed',
};

async function seedIfEmpty() {
  initSchema();

  // Seed admin + sample partner accounts
  let admin = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@okanaganconnect.ca');
  if (!admin) {
    db.prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('admin@okanaganconnect.ca', 'Okanagan Connect Admin', hashPassword('Okanagan2026!'), 'admin');
    admin = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@okanaganconnect.ca');
  }

  let partner = db.prepare('SELECT * FROM users WHERE email = ?').get('partner@okanaganconnect.ca');
  if (!partner) {
    db.prepare('INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, ?)')
      .run('partner@okanaganconnect.ca', 'Claire Henderson', hashPassword('Partner2026!'), 'partner');
    partner = db.prepare('SELECT * FROM users WHERE email = ?').get('partner@okanaganconnect.ca');
  }

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM businesses').get();
  if (countRow.cnt > 0) return;

  // Use pre-generated Sharp WebP assets in /seed/ for instant cold starts & Vercel CDN delivery
  const makeStaticCover = (key) => ({
    url: `/seed/cover-${key}-1600.webp`,
    thumbUrl: `/seed/cover-${key}-800.webp`,
    meta: { preset: 'cover', width: 1600, height: 900, summary: 'Auto-resized 16:9 WebP (1600×900 + 800×450)' },
  });
  const makeStaticLogo = (key) => ({
    url: `/seed/logo-${key}.webp`,
    thumbUrl: `/seed/logo-${key}.webp`,
    preset: 'logo',
    width: 400,
    height: 400,
    summary: 'Auto-trimmed 400×400 square WebP',
  });

  const vineyardCover = makeStaticCover('winery');
  const cafeCover = makeStaticCover('cafe');
  const homeCover = makeStaticCover('homes');
  const waterfrontCover = makeStaticCover('marine');

  const logos = {
    winery: makeStaticLogo('winery'),
    cafe: makeStaticLogo('cafe'),
    homes: makeStaticLogo('homes'),
    marine: makeStaticLogo('marine'),
    dental: makeStaticLogo('dental'),
    accounting: makeStaticLogo('accounting'),
    plumbing: makeStaticLogo('plumbing'),
    law: makeStaticLogo('law'),
  };

  const seedBusinesses = [
    {
      name: 'Cedar Ridge Estate Winery',
      tagline: 'Organic small-lot Okanagan wines & lakeside terrace tastings',
      description:
        'Perched above Okanagan Lake just minutes from downtown Kelowna, Cedar Ridge Estate Winery crafts single-vineyard Pinot Noir, Chardonnay, and sparkling rosés. Enjoy guided terrace tastings, seasonal farm-to-table pairings, and private harvest dinners overlooking the valley.',
      category: 'Wineries & Tasting Rooms',
      community: 'Kelowna',
      address: '4280 Lakeshore Rd, Kelowna, BC V1W 1W4',
      phone: '(250) 555-0142',
      email: 'tastingroom@cedarridgekelowna.ca',
      website: 'https://cedarridgekelowna.example.ca',
      tier: 'premium',
      is_chamber_member: 1,
      is_featured: 1,
      is_spotlight: 1,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: logos.winery,
      cover: vineyardCover,
      promo_offer: {
        title: 'Spring Tasting Flight — 2-for-1 for Kelowna Locals',
        details: 'Mention Okanagan Connect when booking a weekday terrace tasting to enjoy complimentary pairings for your second guest.',
        expires: 'June 30, 2027',
      },
      cta_buttons: [
        { label: 'Book a Tasting', url: 'https://cedarridgekelowna.example.ca/tastings' },
        { label: 'Wine Club', url: 'https://cedarridgekelowna.example.ca/club' },
      ],
      hours: {
        Monday: '11:00 AM – 6:00 PM',
        Tuesday: '11:00 AM – 6:00 PM',
        Wednesday: '11:00 AM – 6:00 PM',
        Thursday: '11:00 AM – 7:00 PM',
        Friday: '11:00 AM – 8:00 PM',
        Saturday: '10:30 AM – 8:00 PM',
        Sunday: '11:00 AM – 6:00 PM',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country'],
    },
    {
      name: 'Bernard Roasters & Bakehouse',
      tagline: 'Small-batch specialty coffee & sourdough pastries in downtown Kelowna',
      description:
        'Locally roasted single-origin beans, laminated sourdough croissants, and warm sunlit seating steps from Kelowna City Park and the waterfront boardwalk. Wholesale coffee supply available for Kelowna offices and restaurants.',
      category: 'Coffee Shops & Bakeries',
      community: 'Kelowna',
      address: '542 Bernard Ave, Kelowna, BC V1Y 6P1',
      phone: '(250) 555-0188',
      email: 'hello@bernardroasters.ca',
      website: 'https://bernardroasters.example.ca',
      tier: 'premium',
      is_chamber_member: 1,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: logos.cafe,
      cover: cafeCover,
      promo_offer: {
        title: 'Free 12oz Bag on First Office Subscription',
        details: 'Kelowna businesses receive a complimentary sample roast box on their first recurring bean delivery.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Order Whole Beans', url: 'https://bernardroasters.example.ca/shop' },
        { label: 'Catering Menu', url: 'https://bernardroasters.example.ca/catering' },
      ],
      hours: {
        Monday: '7:00 AM – 4:30 PM',
        Tuesday: '7:00 AM – 4:30 PM',
        Wednesday: '7:00 AM – 4:30 PM',
        Thursday: '7:00 AM – 4:30 PM',
        Friday: '7:00 AM – 5:00 PM',
        Saturday: '7:30 AM – 5:00 PM',
        Sunday: '8:00 AM – 4:00 PM',
      },
      service_areas: ['Kelowna'],
    },
    {
      name: 'Kelowna Lakeview Custom Homes',
      tagline: 'Architectural lakeside builds & full-scale renovations across the Central Okanagan',
      description:
        'Award-winning residential builder specializing in timber-and-stone Okanagan Lake homes, slope-side engineering, and energy-efficient Step Code construction in Upper Mission, Kettle Valley, and West Kelowna.',
      category: 'Custom Home Builders',
      community: 'Kelowna',
      address: '1628 Dickson Ave Suite 310, Kelowna, BC V1Y 9X1',
      phone: '(250) 555-0164',
      email: 'build@kelownalakeviewhomes.ca',
      website: 'https://kelownalakeviewhomes.example.ca',
      tier: 'standard',
      is_chamber_member: 1,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: logos.homes,
      cover: homeCover,
      cta_buttons: [
        { label: 'View Portfolio', url: 'https://kelownalakeviewhomes.example.ca/projects' },
      ],
      hours: DEFAULT_HOURS,
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland'],
    },
    {
      name: 'Okanagan Marina & Boat Charters',
      tagline: 'Waterfront slip rentals, captain-led lake tours & pontoon rentals',
      description:
        'Explore Okanagan Lake from downtown Kelowna with half-day and full-day pontoon rentals, sunset winery cruises, and seasonal moorage.',
      category: 'Marine & Boat Rentals',
      community: 'Kelowna',
      address: '1354 Water St, Kelowna, BC V1Y 9P4',
      phone: '(250) 555-0195',
      email: 'bookings@okanaganmarinacharters.ca',
      website: 'https://okanaganmarinacharters.example.ca',
      tier: 'basic',
      is_chamber_member: 1,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: logos.marine,
      cover: waterfrontCover,
      hours: DEFAULT_HOURS,
      service_areas: ['Kelowna', 'West Kelowna', 'Peachland'],
    },
    // Seeded Kelowna Chamber of Commerce members (Logo + Name + Address + Individual Category -> Ready to Claim!)
    {
      name: 'Pandosy Village Dental Clinic',
      tagline: 'Kelowna Chamber of Commerce Member',
      description: '',
      category: 'Dental Clinics',
      community: 'Kelowna',
      address: '2918 Pandosy St, Kelowna, BC V1Y 1V9',
      phone: '(250) 555-0112',
      email: '',
      website: 'https://pandosydental.example.ca',
      tier: 'chamber',
      is_chamber_member: 1,
      is_featured: 0,
      is_spotlight: 0,
      is_claimed: 0,
      owner_user_id: null,
      logo: logos.dental,
      cover: { url: '', thumbUrl: '', meta: {} },
      hours: {},
      service_areas: ['Kelowna'],
    },
    {
      name: 'Apex Okanagan Chartered Accountants',
      tagline: 'Kelowna Chamber of Commerce Member',
      description: '',
      category: 'Accounting & Tax Advisory',
      community: 'Kelowna',
      address: '1708 Dolphin Ave Suite 400, Kelowna, BC V1Y 9S4',
      phone: '(250) 555-0137',
      email: '',
      website: 'https://apexokanagancpa.example.ca',
      tier: 'chamber',
      is_chamber_member: 1,
      is_featured: 0,
      is_spotlight: 0,
      is_claimed: 0,
      owner_user_id: null,
      logo: logos.accounting,
      cover: { url: '', thumbUrl: '', meta: {} },
      hours: {},
      service_areas: ['Kelowna'],
    },
    {
      name: 'Valley Peak Plumbing & HVAC',
      tagline: 'Kelowna Chamber of Commerce Member',
      description: '',
      category: 'Plumbing & Heating',
      community: 'Kelowna',
      address: '2040 Enterprise Way Unit 104, Kelowna, BC V1Y 9T5',
      phone: '(250) 555-0171',
      email: '',
      website: 'https://valleypeakplumbing.example.ca',
      tier: 'chamber',
      is_chamber_member: 1,
      is_featured: 0,
      is_spotlight: 0,
      is_claimed: 0,
      owner_user_id: null,
      logo: logos.plumbing,
      cover: { url: '', thumbUrl: '', meta: {} },
      hours: {},
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country'],
    },
    {
      name: 'Bennett & Lakeshore Law Group',
      tagline: 'Kelowna Chamber of Commerce Member',
      description: '',
      category: 'Legal Services',
      community: 'Kelowna',
      address: '1475 Ellis St Suite 200, Kelowna, BC V1Y 2A3',
      phone: '(250) 555-0150',
      email: '',
      website: 'https://bennettlakeshorelaw.example.ca',
      tier: 'chamber',
      is_chamber_member: 1,
      is_featured: 0,
      is_spotlight: 0,
      is_claimed: 0,
      owner_user_id: null,
      logo: logos.law,
      cover: { url: '', thumbUrl: '', meta: {} },
      hours: {},
      service_areas: ['Kelowna'],
    },
  ];

  const insertStmt = db.prepare(`
    INSERT INTO businesses (
      slug, owner_user_id, name, tagline, description, category_slug, extra_categories,
      community, address, city, province, service_area_only, service_areas, lat, lng,
      phone, email, website, tier, is_chamber_member, is_featured, is_spotlight, is_claimed,
      status, logo_url, logo_meta, cover_url, cover_thumb_url, cover_meta,
      promo_offer, cta_buttons, hours
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, 'BC', 0, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      'active', ?, ?, ?, ?, ?,
      ?, ?, ?
    )
  `);

  for (const b of seedBusinesses) {
    const cat = ensureCategory(b.category);
    const slug = makeUniqueBusinessSlug(b.name);
    const coords = estimateCoordinates(b.address, b.community, b.name);
    insertStmt.run(
      slug,
      b.owner_user_id,
      b.name,
      b.tagline || '',
      b.description || '',
      cat.slug,
      '[]',
      b.community,
      b.address,
      b.community,
      JSON.stringify(b.service_areas || [b.community]),
      coords.lat,
      coords.lng,
      b.phone || '',
      b.email || '',
      b.website || '',
      b.tier,
      b.is_chamber_member ? 1 : 0,
      b.is_featured ? 1 : 0,
      b.is_spotlight ? 1 : 0,
      b.is_claimed ? 1 : 0,
      b.logo?.url || '',
      JSON.stringify(b.logo || {}),
      b.cover?.url || '',
      b.cover?.thumbUrl || '',
      JSON.stringify(b.cover?.meta || {}),
      JSON.stringify(b.promo_offer || {}),
      JSON.stringify(b.cta_buttons || []),
      JSON.stringify(b.hours || {})
    );
  }
}

module.exports = {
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
};
