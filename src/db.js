const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'okanagan-connect-data')
  : path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'okanagan-connect.db');

let _db = null;
function getDb() {
  if (!_db) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const { DatabaseSync } = require('node:sqlite');
    _db = new DatabaseSync(DB_PATH);
    _db.exec('PRAGMA foreign_keys = ON;');
  }
  return _db;
}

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
    if (addr.includes('adams')) {
      lat = 49.9412; lng = -119.3982;
    } else if (addr.includes('cooper')) {
      lat = 49.8806; lng = -119.4488;
    } else if (addr.includes('leon') || addr.includes('bernard') || addr.includes('water st') || addr.includes('ellis') || addr.includes('lawrence')) {
      lat = 49.8861; lng = -119.4952;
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
  const db = getDb();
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
  const db = getDb();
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
  const db = getDb();
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (db.prepare('SELECT 1 FROM businesses WHERE slug = ?').get(candidate)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

function safeJson(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function hydrateBusiness(row, categoryLookup = null) {
  if (!row) return null;
  let categoryName = row.category_slug;
  if (categoryLookup && typeof categoryLookup.get === 'function') {
    categoryName = categoryLookup.get(row.category_slug) || row.category_slug;
  } else if (categoryLookup && typeof categoryLookup === 'object') {
    categoryName = categoryLookup[row.category_slug] || row.category_slug;
  } else {
    const db = getDb();
    const cat = db.prepare('SELECT name, slug FROM categories WHERE slug = ?').get(row.category_slug);
    if (cat) categoryName = cat.name;
  }
  return {
    ...row,
    category_name: categoryName,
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

function getSeedBusinesses(partnerUserId) {
  // Pre-generated Sharp WebP assets in /seed/ for instant cold starts & CDN delivery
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

  const partner = { id: partnerUserId };

  return [
    {
      name: 'Local Marketing Plus SEO',
      tagline: 'We Make The Phone Ring — Websites, AI Voice Assistants & Local SEO in Kelowna',
      description:
        'Founded in 2012 by Jo Ann McLellan, Local Marketing Plus SEO helps Kelowna trades and local service businesses grow with conversion-focused website design, Local SEO, Google Maps 3-Pack optimization, Google AI Overviews visibility, Ava 24/7 AI Virtual Voice Receptionist systems, The Tidal Wave Formula growth framework, and online reputation & review management.',
      category: 'Websites, AI & SEO Marketing',
      extra_categories: ['Web Design', 'AI & Marketing'],
      community: 'Kelowna',
      address: 'Kelowna, BC',
      service_area_only: 1,
      phone: '(250) 979-8835',
      email: 'joann@localmarketingplus.ca',
      website: 'https://localmarketingplus.ca/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 1,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('local-marketing-plus'),
      cover: makeStaticCover('local-marketing-plus'),
      promo_offer: {
        title: 'Free 100-Point Website & Local SEO Audit',
        details: 'Get a personalized audit covering your Kelowna website speed, Google Maps ranking, AI search readiness, and conversion opportunities.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Free SEO Audit', url: 'https://audit.localmarketingplus.ca/' },
        { label: 'Website Design', url: 'https://localmarketingplus.ca/web-design/' },
        { label: 'Ava 24/7 AI Assistant', url: 'https://localmarketingplus.ca/ai-virtual-assistant/' },
        { label: 'Local SEO Services', url: 'https://localmarketingplus.ca/seo/' },
      ],
      hours: {
        Monday: '8:30 AM – 5:00 PM',
        Tuesday: '8:30 AM – 5:00 PM',
        Wednesday: '8:30 AM – 5:00 PM',
        Thursday: '8:30 AM – 5:00 PM',
        Friday: '8:30 AM – 5:00 PM',
        Saturday: 'Closed',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Vernon', 'Penticton'],
    },
    {
      name: 'Trevi Pools & Spas — Kelowna',
      tagline: 'Canadian-made hot tubs, swim spas & inground pool installations in Kelowna',
      description:
        'Backed by over 50 years of Trevi manufacturing excellence, Trevi Pools & Spas Kelowna delivers factory-direct Canadian-made Lacus hot tubs, swim spas, and inground, semi-inground, and above-ground pool installations engineered for Okanagan slopes and terrain. Visit the Adams Rd showroom for free pool and spa water testing, chemicals, liners, spring openings, fall closings, and Financeit financing options.',
      category: 'Pools & Spas',
      community: 'Kelowna',
      address: '151 Adams Rd #3, Kelowna, BC V1X 7T5',
      service_area_only: 0,
      phone: '(778) 753-0141',
      email: '',
      website: 'https://trevipoolsandspas.ca/kelowna-bc/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('trevi'),
      cover: makeStaticCover('trevi'),
      promo_offer: {
        title: 'Free Pool & Spa Water Testing at Our Adams Rd Showroom',
        details: 'Bring a water sample from your pool or hot tub to 151 Adams Rd #3 in Kelowna for complimentary professional water testing and balancing advice. Please call ahead before visiting.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Kelowna Showroom & Spas', url: 'https://trevipoolsandspas.ca/kelowna-bc/' },
        { label: 'Contact Kelowna Team', url: 'https://trevipoolsandspas.ca/contact-kelowna/' },
        { label: 'Pool Supplies & Water Care', url: 'https://trevipoolsandspas.ca/kelowna-bc/pool-supplies/' },
      ],
      hours: {
        Monday: '9:00 AM – 5:00 PM (Call ahead)',
        Tuesday: '9:00 AM – 5:00 PM (Call ahead)',
        Wednesday: '9:00 AM – 5:00 PM (Call ahead)',
        Thursday: '9:00 AM – 5:00 PM (Call ahead)',
        Friday: '9:00 AM – 5:00 PM (Call ahead)',
        Saturday: '10:00 AM – 4:00 PM (Call ahead)',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland'],
    },
    {
      name: 'Andrew Smith — Kelowna Real Estate',
      tagline: '30+ years of award-winning Kelowna luxury, waterfront & residential real estate',
      description:
        'With over three decades of award-winning experience as a Royal LePage Kelowna Realtor, Andrew (Andy) Smith provides seasoned market analysis, skilled negotiation, and trusted guidance for home buyers and sellers across Kelowna, Lower Mission, Upper Mission, Kettle Valley, downtown condos, waterfront estates, West Kelowna, and Lake Country.',
      category: 'Real Estate',
      community: 'Kelowna',
      address: '1-1890 Cooper Rd, Kelowna, BC V1Y 8B7',
      service_area_only: 0,
      phone: '(250) 979-8066',
      email: '',
      website: 'https://okanaganbc.com/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('andrew-smith'),
      cover: makeStaticCover('andrew-smith'),
      promo_offer: {
        title: 'Complimentary Kelowna Home Valuation',
        details: 'Curious what your home or condo is worth in today’s Kelowna market? Request a free, data-backed Comparative Market Analysis.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Search Kelowna Homes', url: 'https://okanaganbc.com/' },
        { label: 'Sell Your Home', url: 'https://okanaganbc.com/sell-my-home/' },
        { label: 'Contact Andrew', url: 'https://okanaganbc.com/contact/' },
      ],
      hours: {
        Monday: '8:00 AM – 8:00 PM',
        Tuesday: '8:00 AM – 8:00 PM',
        Wednesday: '8:00 AM – 8:00 PM',
        Thursday: '8:00 AM – 8:00 PM',
        Friday: '8:00 AM – 8:00 PM',
        Saturday: '9:00 AM – 6:00 PM',
        Sunday: '9:00 AM – 6:00 PM',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland'],
    },
    {
      name: 'Kierra Smith — Kelowna Realtor',
      tagline: 'Two-time Olympian & Royal LePage Kelowna Realtor delivering high-performance results',
      description:
        'Named Royal LePage Kelowna Rookie of the Year, Kierra Smith brings the elite focus, preparation, and goal-oriented discipline of a two-time Canadian Olympic swimmer to every real estate transaction. Helping Kelowna buyers and sellers with real-time MLS search, neighbourhood market insights, accurate pricing, and hands-on home staging advice.',
      category: 'Real Estate',
      community: 'Kelowna',
      address: '1-1890 Cooper Rd, Kelowna, BC V1Y 8B7',
      service_area_only: 0,
      phone: '(250) 300-1114',
      email: '',
      website: 'https://kierrasmith.com/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('kierra-smith'),
      cover: makeStaticCover('kierra-smith'),
      cta_buttons: [
        { label: 'Explore Kelowna Properties', url: 'https://kierrasmith.com/' },
        { label: 'Selling Your Home', url: 'https://kierrasmith.com/selling-your-home/' },
      ],
      hours: {
        Monday: '8:00 AM – 8:00 PM',
        Tuesday: '8:00 AM – 8:00 PM',
        Wednesday: '8:00 AM – 8:00 PM',
        Thursday: '8:00 AM – 8:00 PM',
        Friday: '8:00 AM – 8:00 PM',
        Saturday: '9:00 AM – 6:00 PM',
        Sunday: '9:00 AM – 6:00 PM',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland'],
    },
    {
      name: 'Oasis Cleaning Okanagan',
      tagline: 'Locally woman-owned, insured & bonded professional house cleaning in Kelowna',
      description:
        'Led by founder Chelsea Brown, Oasis Cleaning Okanagan delivers a higher standard of clean across Kelowna, West Kelowna, Lake Country, and Peachland. Every background-checked, WorkSafeBC-registered employee completes hands-on training—offering recurring house cleaning, deep cleaning, move-in/move-out cleans, Airbnb & vacation rental turnovers, and cleaning services for seniors, with unscented natural product options.',
      category: 'Cleaning Services',
      community: 'Kelowna',
      address: '347 Leon Ave Ste 210, Kelowna, BC V1Y 8C7',
      service_area_only: 0,
      phone: '(250) 986-1657',
      email: '',
      website: 'https://oasiscleaningokanagan.ca/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('oasis-cleaning'),
      cover: makeStaticCover('oasis-cleaning'),
      promo_offer: {
        title: 'Complimentary Walkthrough for Recurring House Cleaning',
        details: 'We document your personal home preferences during a free walkthrough so every clean matches your exact priorities.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Request a Quote', url: 'https://oasiscleaningokanagan.ca/contact-us/' },
        { label: 'Deep Cleaning Services', url: 'https://oasiscleaningokanagan.ca/deep-cleaning/' },
      ],
      hours: {
        Monday: '9:00 AM – 5:00 PM',
        Tuesday: '9:00 AM – 5:00 PM',
        Wednesday: '9:00 AM – 5:00 PM',
        Thursday: '9:00 AM – 5:00 PM',
        Friday: '9:00 AM – 5:00 PM',
        Saturday: '9:00 AM – 5:00 PM',
        Sunday: '9:00 AM – 5:00 PM',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland'],
    },
    {
      name: 'Lawn Mowing Kelowna',
      tagline: 'Reliable, affordable residential & commercial lawn mowing in Kelowna',
      description:
        'Locally operated by Emmet Smith and the Grasshopper Lawnmowing Kelowna crew, Lawn Mowing Kelowna delivers dependable, crisp weekly and bi-weekly residential lawn mowing, commercial grounds care, seasonal yard cleanups, tree and hedge trimming, and hand weed control tailored to Kelowna properties.',
      category: 'Lawn Care & Mowing',
      community: 'Kelowna',
      address: 'Kelowna, BC',
      service_area_only: 1,
      phone: '(778) 821-3638',
      email: 'grasshopperkelowna@gmail.com',
      website: 'https://lawnmowingkelowna.com/',
      tier: 'standard',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('lawn-mowing'),
      cover: makeStaticCover('lawn-mowing'),
      cta_buttons: [
        { label: 'Request Lawn Care Quote', url: 'https://lawnmowingkelowna.com/' },
      ],
      hours: {
        Monday: '8:00 AM – 6:00 PM',
        Tuesday: '8:00 AM – 6:00 PM',
        Wednesday: '8:00 AM – 6:00 PM',
        Thursday: '8:00 AM – 6:00 PM',
        Friday: '8:00 AM – 6:00 PM',
        Saturday: '8:00 AM – 4:00 PM',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country'],
    },
    {
      name: 'OK Valley Landscapes',
      tagline: '20+ years of Kelowna irrigation, backflow testing & full-service landscaping',
      description:
        'Led by Craig Foley—bringing 13 years as Head Irrigation & Horticulture Technician for School District 23 and over 20 years serving the Okanagan—Okanagan Valley Landscapes Ltd is BBB Accredited (A+) and a member of the IIABC, BCWWA, and WCTA. Specializing in residential, strata, and commercial irrigation installations, sprinkler repairs, spring start-ups, fall blowouts, certified backflow testing, core aeration, sod installation, and complete landscape design and yard upkeep.',
      category: 'Landscaping & Irrigation',
      community: 'Kelowna',
      address: 'Kelowna, BC',
      service_area_only: 1,
      phone: '(250) 863-2105',
      email: 'okvalleylandscapes@gmail.com',
      website: 'https://okvalleylandscapes.com/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('ok-valley'),
      cover: makeStaticCover('ok-valley'),
      promo_offer: {
        title: 'Early Booking: Spring Start-Ups, Backflow Tests & Strata Contracts',
        details: 'Reserve your spring irrigation start-up, annual certified backflow test, or strata & commercial grounds maintenance early.',
        expires: 'Spring 2027',
      },
      cta_buttons: [
        { label: 'Get a Free Quote', url: 'https://okvalleylandscapes.com/contact/' },
        { label: 'Landscape Design', url: 'https://okvalleylandscapes.com/kelowna-landscape-design/' },
      ],
      hours: {
        Monday: '7:00 AM – 5:00 PM',
        Tuesday: '7:00 AM – 5:00 PM',
        Wednesday: '7:00 AM – 5:00 PM',
        Thursday: '7:00 AM – 5:00 PM',
        Friday: '7:00 AM – 5:00 PM',
        Saturday: '7:00 AM – 3:00 PM',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Vernon'],
    },
    {
      name: 'Thrive Energy Inc.',
      tagline: 'Okanagan Registered Energy Advisors, BC Step Code & EnerGuide evaluations',
      description:
        'Locally owned and family-run across Kelowna, West Kelowna, and the Okanagan Valley, Thrive Energy Inc. pairs accredited NRCan and CACEA Registered Energy Advisors with practical real-world construction expertise. Providing BC Energy Step Code HOT2000 modeling, CSA F280-12 heat-loss/heat-gain mechanical calculations, mid-construction blower door airtightness testing, EnerGuide evaluations and rebate guidance, deep energy retrofits, and CMHC MLI Select multi-unit consulting.',
      category: 'Energy Advisors & Building Science',
      community: 'Kelowna',
      address: 'Kelowna & West Kelowna, BC',
      service_area_only: 1,
      phone: '(778) 867-0242',
      email: '',
      website: 'https://thriveenergyinc.com/',
      tier: 'premium',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('thrive-energy'),
      cover: makeStaticCover('thrive-energy'),
      promo_offer: {
        title: 'Fast 3-Day Target Turnaround for Single-Family Step Code Files',
        details: 'Keep your Kelowna or Okanagan build permit moving on schedule with rapid HOT2000 energy modeling and CSA F280 calculations.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Talk to an Energy Advisor', url: 'https://thriveenergyinc.com/contact-us/' },
        { label: 'Kelowna Energy Consulting', url: 'https://thriveenergyinc.com/energy-consultant-kelowna-bc/' },
      ],
      hours: {
        Monday: '8:00 AM – 5:00 PM',
        Tuesday: '8:00 AM – 5:00 PM',
        Wednesday: '8:00 AM – 5:00 PM',
        Thursday: '8:00 AM – 5:00 PM',
        Friday: '8:00 AM – 5:00 PM',
        Saturday: 'Closed',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland', 'Vernon', 'Penticton', 'Summerland'],
    },
    {
      name: 'Kelowna Weed Wacker',
      tagline: 'Wack ’Em, Pull ’Em, Spray ’Em, Haul ’Em — Okanagan weed removal & brush cutting',
      description:
        'Serving residential yards and large field brush cutting across Kelowna, West Kelowna, Lake Country, Peachland, and Penticton, Kelowna Weed Wacker tackles out-of-control and invasive Okanagan weeds—including Canada Thistle, Yellow Toadflax, Common Tansy, Scots Broom, and Curly Dock. Offering heavy-duty weed wacking, root-level hand pulling, standard or eco-friendly spraying, and complete yard waste hauling.',
      category: 'Weed Control & Brush Clearing',
      community: 'Kelowna',
      address: 'Kelowna, BC',
      service_area_only: 1,
      phone: '(778) 581-5547',
      email: 'tylerklippenstein@gmail.com',
      website: 'https://kelownaweedwacker.ca/',
      tier: 'standard',
      is_chamber_member: 0,
      is_featured: 1,
      is_spotlight: 0,
      is_claimed: 1,
      owner_user_id: partner.id,
      logo: makeStaticLogo('kelowna-weed-wacker'),
      cover: makeStaticCover('kelowna-weed-wacker'),
      promo_offer: {
        title: 'Call or Text (778) 581-5547 for a Free Quote',
        details: 'Fast free estimates for residential yards, hillside weed clearing, invasive weed removal, and large field brush cutting across the Okanagan.',
        expires: 'Ongoing',
      },
      cta_buttons: [
        { label: 'Request a Free Quote', url: 'https://kelownaweedwacker.ca/' },
      ],
      hours: {
        Monday: '8:00 AM – 6:00 PM',
        Tuesday: '8:00 AM – 6:00 PM',
        Wednesday: '8:00 AM – 6:00 PM',
        Thursday: '8:00 AM – 6:00 PM',
        Friday: '8:00 AM – 6:00 PM',
        Saturday: '8:00 AM – 4:00 PM',
        Sunday: 'Closed',
      },
      service_areas: ['Kelowna', 'West Kelowna', 'Lake Country', 'Peachland', 'Penticton'],
    },
  ];
}

async function seedIfEmpty() {
  initSchema();
  const db = getDb();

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

  const seedBusinesses = getSeedBusinesses(partner.id);

  const insertStmt = db.prepare(`
    INSERT INTO businesses (
      slug, owner_user_id, name, tagline, description, category_slug, extra_categories,
      community, address, city, province, service_area_only, service_areas, lat, lng,
      phone, email, website, tier, is_chamber_member, is_featured, is_spotlight, is_claimed,
      status, logo_url, logo_meta, cover_url, cover_thumb_url, cover_meta,
      promo_offer, cta_buttons, hours
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      ?, ?, ?, 'BC', ?, ?, ?, ?,
      ?, ?, ?, ?, ?, ?, ?, ?,
      'active', ?, ?, ?, ?, ?,
      ?, ?, ?
    )
  `);

  for (const b of seedBusinesses) {
    const cat = ensureCategory(b.category);
    const extraCatSlugs = (b.extra_categories || [])
      .map((c) => ensureCategory(c).slug)
      .filter((s) => s !== cat.slug);
    const slug = makeUniqueBusinessSlug(b.name);
    const coords = estimateCoordinates(b.address, b.community, b.name);
    insertStmt.run(
      slug,
      b.owner_user_id,
      b.name,
      b.tagline || '',
      b.description || '',
      cat.slug,
      JSON.stringify(extraCatSlugs),
      b.community,
      b.address,
      b.community,
      b.service_area_only ? 1 : 0,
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
  getDb,
  OKANAGAN_COMMUNITIES,
  slugify,
  hashPassword,
  verifyPassword,
  estimateCoordinates,
  ensureCategory,
  makeUniqueBusinessSlug,
  hydrateBusiness,
  getSeedBusinesses,
  seedIfEmpty,
};
