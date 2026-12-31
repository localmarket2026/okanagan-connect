/* Okanagan Connect — Main Frontend Router, Public Directory, Profiles, Communities & Maps */
(() => {
  const mainEl = document.getElementById('app-main');
  const toastStack = document.getElementById('toast-stack');

  const state = {
    bootstrap: null,
    user: null,
    activeMaps: [],
  };

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isPaidProfile(b) {
    const tier = String(b?.tier || '').toLowerCase();
    return Boolean(tier && tier !== 'free' && tier !== 'chamber');
  }

  function toTelHref(phone) {
    const digits = String(phone || '').replace(/\D+/g, '');
    if (!digits) return '';
    return `tel:${digits.length === 10 ? '+1' + digits : '+' + digits}`;
  }

  function toast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
    el.textContent = message;
    toastStack.appendChild(el);
    setTimeout(() => el.remove(), 4600);
  }

  function clearMaps() {
    for (const m of state.activeMaps) {
      try {
        m.remove();
      } catch {}
    }
    state.activeMaps = [];
  }

  async function refreshBootstrap() {
    const res = await fetch('/api/bootstrap');
    state.bootstrap = await res.json();
    state.user = state.bootstrap.user;
    updateHeaderAuth();
  }

  function updateHeaderAuth() {
    const portalBtn = document.getElementById('nav-portal-btn');
    const listBtn = document.getElementById('nav-list-btn');
    if (state.user) {
      portalBtn.textContent = state.user.role === 'admin' ? 'Admin Console' : 'Partner Portal';
      portalBtn.setAttribute('href', state.user.role === 'admin' ? '/admin' : '/portal');
      portalBtn.setAttribute('data-nav', state.user.role === 'admin' ? '/admin' : '/portal');
      listBtn.textContent = '+ Add Listing';
    } else {
      portalBtn.textContent = 'Partner Login';
      portalBtn.setAttribute('href', '/login');
      portalBtn.setAttribute('data-nav', '/login');
      listBtn.textContent = 'List Business';
    }
  }

  function updateActiveNav(pathname) {
    document.querySelectorAll('.main-nav a').forEach((a) => {
      const target = a.getAttribute('data-nav');
      const isMatch =
        pathname === target || (target !== '/' && pathname.startsWith(target + '/'));
      a.classList.toggle('active', isMatch);
    });
    const exploreTrigger = document.getElementById('explore-trigger');
    if (exploreTrigger) {
      const isExplore = ['/things-to-do', '/community-events', '/home-and-living', '/community-spotlight'].includes(pathname);
      exploreTrigger.classList.toggle('active', isExplore);
    }
  }

  function navigate(path) {
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    const drawer = document.getElementById('mobile-drawer');
    if (drawer) drawer.hidden = true;
    const toggle = document.getElementById('mobile-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    const dropdown = document.getElementById('explore-dropdown');
    if (dropdown) dropdown.classList.remove('open');
    const trigger = document.getElementById('explore-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderRoute();
  }

  function getContext() {
    return {
      bootstrap: state.bootstrap,
      user: state.user,
      refreshBootstrap,
      navigate,
      toast,
      renderBusinessCard,
    };
  }

  // ---- Shared Components ----

  function renderBusinessCard(b) {
    const hasCover = Boolean(b.cover_thumb_url || b.cover_url);
    const initials = esc(b.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());

    return `
      <article class="biz-card">
        <a href="/businesses/${esc(b.slug)}" data-nav="/businesses/${esc(b.slug)}" class="biz-card-cover ${hasCover ? '' : 'chamber-cover'}">
          ${
            hasCover
              ? `<img src="${esc(b.cover_thumb_url || b.cover_url)}" alt="${esc(b.name)}" class="cover-img" loading="lazy" />`
              : `<div class="chamber-cover-logo">
                  ${b.logo_url ? `<img src="${esc(b.logo_url)}" alt="${esc(b.name)} logo" loading="lazy" />` : `<div class="biz-logo-initials">${initials}</div>`}
                </div>`
          }
          <div class="biz-card-badges">
            ${b.is_spotlight ? '<span class="badge badge-spotlight">Spotlight</span>' : b.is_featured ? '<span class="badge badge-featured">Featured</span>' : ''}
            ${!b.is_claimed ? '<span class="badge badge-claim">Claimable</span>' : ''}
          </div>
        </a>

        <div class="biz-card-body">
          <div class="biz-card-header">
            <div class="biz-logo-box">
              ${b.logo_url ? `<img src="${esc(b.logo_url)}" alt="${esc(b.name)} logo" loading="lazy" />` : `<div class="biz-logo-initials">${initials}</div>`}
            </div>
            <div class="biz-card-title-wrap">
              <div class="biz-card-title">
                <a href="/businesses/${esc(b.slug)}" data-nav="/businesses/${esc(b.slug)}" style="color:inherit;">${esc(b.name)}</a>
              </div>
              <div class="biz-card-cat">${esc(b.category_name)}</div>
            </div>
          </div>

          ${
            b.tagline || b.description
              ? `<p class="biz-card-desc">${esc(b.tagline || b.description)}</p>`
              : `<p class="biz-card-desc muted">Listed Kelowna Chamber of Commerce member. Verified local address in ${esc(b.community)}.</p>`
          }

          <div class="biz-card-meta">
            <span>${b.service_area_only ? `Serves ${esc((b.service_areas || [b.community]).join(', '))}` : esc(b.address || `${b.community}, BC`)}</span>
            ${
              b.phone
                ? isPaidProfile(b)
                  ? `<span><a href="${toTelHref(b.phone)}" style="font-weight:600;">${esc(b.phone)}</a></span>`
                  : `<span>${esc(b.phone)}</span>`
                : ''
            }
          </div>

          <div class="biz-card-footer">
            <a href="/businesses/${esc(b.slug)}" class="btn btn-ghost btn-sm" data-nav="/businesses/${esc(b.slug)}">View Profile</a>
            ${
              !b.is_claimed
                ? `<a href="/claim/${esc(b.slug)}" class="btn btn-gold btn-sm" data-nav="/claim/${esc(b.slug)}">Claim Business</a>`
                : b.website
                  ? `<a href="${esc(b.website)}" target="_blank" rel="noopener" class="btn btn-lake btn-sm">Website ↗</a>`
                  : ''
            }
          </div>
        </div>
      </article>
    `;
  }

  function initLeafletMap(containerId, businesses, center = [49.888, -119.496], zoom = 12) {
    const el = document.getElementById(containerId);
    if (!el || typeof window.L === 'undefined') return;
    const map = window.L.map(el, { scrollWheelZoom: false }).setView(center, zoom);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const bounds = [];
    businesses.forEach((b) => {
      if (typeof b.lat === 'number' && typeof b.lng === 'number') {
        const marker = window.L.marker([b.lat, b.lng]).addTo(map);
        marker.bindPopup(
          `<strong>${esc(b.name)}</strong><br /><span>${esc(b.category_name)}</span><br /><small>${esc(b.address || b.community)}</small><br /><a href="/businesses/${esc(b.slug)}" data-nav="/businesses/${esc(b.slug)}">View Listing →</a>`
        );
        bounds.push([b.lat, b.lng]);
      }
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
    } else if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    }
    state.activeMaps.push(map);
  }

  function getPacificOpenStatus(hours) {
    if (!hours || Object.keys(hours).length === 0) return null;
    try {
      const now = new Date();
      const dayName = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Vancouver',
        weekday: 'long',
      }).format(now);
      const todayHours = hours[dayName];
      if (!todayHours) return null;
      return { dayName, todayHours };
    } catch {
      return null;
    }
  }

  // ---- Page 1: Homepage (/) ----
  async function renderHome() {
    document.title = 'Okanagan Connect — Kelowna & Okanagan Valley Business Directory';
    const { activeCategories, communities, spotlight, featured, stats } = state.bootstrap;

    const chamberRes = await fetch('/api/businesses?chamber=1&claimed=0');
    const chamberData = await chamberRes.json();
    const unclaimedChamber = (chamberData.businesses || []).slice(0, 3);

    mainEl.innerHTML = `
      <section class="hero">
        <img src="/images/kelowna-lake-hero.jpg" alt="Okanagan Lake and Kelowna at golden hour" class="hero-bg" width="1600" height="900" fetchpriority="high" decoding="async" />
        <div class="hero-scrim"></div>
        <div class="container hero-content">
          <span class="hero-kicker">Kelowna &amp; Okanagan Valley, British Columbia</span>
          <h1>Discover Trusted Local Businesses Across Kelowna</h1>
          <p class="hero-lead">
            The automated community directory built for Kelowna residents, newcomers, and Chamber of Commerce members—where every business goes in its own category and every uploaded photo is automatically resized for crisp presentation.
          </p>

          <form class="hero-search-bar" id="hero-search-form">
            <input type="text" id="hs-q" placeholder="Search wineries, plumbers, dental, cafes, law..." aria-label="Search businesses" />
            <select id="hs-cat" aria-label="Filter by category">
              <option value="all">All Categories (${activeCategories.length})</option>
              ${activeCategories.map((c) => `<option value="${esc(c.slug)}">${esc(c.name)} (${c.count})</option>`).join('')}
            </select>
            <select id="hs-comm" aria-label="Filter by community">
              <option value="all">All Okanagan</option>
              ${communities.map((c) => `<option value="${esc(c.name)}" ${c.name === 'Kelowna' ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <button type="submit" class="btn btn-gold">Search</button>
          </form>

          <div class="hero-actions">
            <a href="/businesses" class="btn btn-primary" data-nav="/businesses">Browse Full Directory</a>
            <a href="/become-a-partner" class="btn btn-outline-light" data-nav="/become-a-partner">List Your Business</a>
          </div>

          <div class="hero-stats">
            <div><strong>${stats.totalListings}</strong> Active Businesses</div>
            <div><strong>${stats.activeCategoryCount}</strong> Dedicated Categories</div>
            <div><strong>9</strong> Okanagan Communities</div>
            <div><strong>100%</strong> Auto-Resized WebP Imagery</div>
          </div>
        </div>
      </section>

      <!-- Dynamic Categories (Only shows categories with active businesses!) -->
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Browse Kelowna by Category</h2>
              <p>Each business has its own dedicated category. Only active categories with live listings appear here—no empty dead ends.</p>
            </div>
            <a href="/businesses" class="btn btn-ghost btn-sm" data-nav="/businesses">Explore All →</a>
          </div>
          <div class="category-grid">
            ${activeCategories
              .map(
                (c) => `
              <a href="/businesses?category=${esc(c.slug)}" class="cat-chip" data-nav="/businesses?category=${esc(c.slug)}">
                <span>${esc(c.name)}</span>
                <span class="cat-count">${c.count}</span>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- Explore Okanagan Connect — 4 Dedicated Local Guides -->
      <section class="section section-alt">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Explore Okanagan Connect</h2>
              <p>Dedicated local guides for attractions, monthly events, trusted home services, and inspiring community stories across all 9 Okanagan communities.</p>
            </div>
          </div>
          <div class="explore-hub-grid">
            <a href="/things-to-do" class="explore-hub-card" data-nav="/things-to-do">
              <div class="explore-hub-media"><img src="/images/okanagan-january-hero.webp" alt="Things to Do in the Okanagan" loading="lazy" /></div>
              <div class="explore-hub-body">
                <h3>Things to Do</h3>
                <p class="muted-sm">Attractions, recreation &amp; activities — starting with 45 January picks.</p>
                <span class="explore-hub-link">Explore January →</span>
              </div>
            </a>
            <a href="/community-events" class="explore-hub-card" data-nav="/community-events">
              <div class="explore-hub-media"><img src="/images/okanagan-events-hero.webp" alt="Okanagan Community Events" loading="lazy" /></div>
              <div class="explore-hub-body">
                <h3>Community Events</h3>
                <p class="muted-sm">Festivals, winter markets, hockey nights &amp; local events across 9 towns.</p>
                <span class="explore-hub-link">View January Events →</span>
              </div>
            </a>
            <a href="/home-and-living" class="explore-hub-card" data-nav="/home-and-living">
              <div class="explore-hub-media"><img src="/images/okanagan-home-living-hero.webp" alt="Home and Living in Kelowna" loading="lazy" /></div>
              <div class="explore-hub-body">
                <h3>Home &amp; Living</h3>
                <p class="muted-sm">Trusted Kelowna contractors, real estate &amp; professional services.</p>
                <span class="explore-hub-link">Browse Local Pros →</span>
              </div>
            </a>
            <a href="/community-spotlight" class="explore-hub-card" data-nav="/community-spotlight">
              <div class="explore-hub-media"><img src="/images/okanagan-spotlight-hero.webp" alt="Okanagan Community Spotlight" loading="lazy" /></div>
              <div class="explore-hub-body">
                <h3>Community Spotlight</h3>
                <p class="muted-sm">Local charities, nonprofits &amp; inspiring Okanagan community stories.</p>
                <span class="explore-hub-link">Read Local Stories →</span>
              </div>
            </a>
          </div>
        </div>
      </section>

      ${
        spotlight
          ? `
      <section class="section section-alt">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Kelowna Spotlight Partner</h2>
              <p>Featured full-width homepage showcase with automatically resized 16:9 WebP photography.</p>
            </div>
          </div>
          <div class="spotlight-card">
            <a href="/businesses/${esc(spotlight.slug)}" data-nav="/businesses/${esc(spotlight.slug)}" class="spotlight-media">
              <img src="${esc(spotlight.cover_url || '/images/okanagan-vineyard.jpg')}" alt="${esc(spotlight.name)}" />
            </a>
            <div class="spotlight-body">
              <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                <span class="badge badge-spotlight">Homepage Spotlight</span>
                <span class="badge badge-category">${esc(spotlight.category_name)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:0.9rem;margin-top:0.25rem;">
                <div class="biz-logo-box">${spotlight.logo_url ? `<img src="${esc(spotlight.logo_url)}" alt="${esc(spotlight.name)}" />` : ''}</div>
                <div>
                  <h3 style="font-size:1.35rem;">${esc(spotlight.name)}</h3>
                  <span class="muted-sm">${esc(spotlight.address)}${spotlight.phone && isPaidProfile(spotlight) ? ` · <a href="${toTelHref(spotlight.phone)}" style="font-weight:600;">${esc(spotlight.phone)}</a>` : spotlight.phone ? ` · ${esc(spotlight.phone)}` : ''}</span>
                </div>
              </div>
              <p style="color:var(--ink-700);margin:0.25rem 0 0.5rem;">${esc(spotlight.description)}</p>
              <div style="display:flex;gap:0.65rem;flex-wrap:wrap;">
                <a href="/businesses/${esc(spotlight.slug)}" class="btn btn-primary" data-nav="/businesses/${esc(spotlight.slug)}">View Full Profile</a>
                ${spotlight.website ? `<a href="${esc(spotlight.website)}" target="_blank" rel="noopener" class="btn btn-ghost">Visit Website ↗</a>` : ''}
              </div>
            </div>
          </div>
        </div>
      </section>`
          : ''
      }

      <!-- Featured Kelowna Partners -->
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Featured Kelowna Community Partners</h2>
              <p>Every cover photo and square logo is automatically normalized on upload—zero letterboxing or stretched flyers.</p>
            </div>
            <a href="/businesses" class="btn btn-ghost btn-sm" data-nav="/businesses">View All Businesses →</a>
          </div>
          <div class="business-grid">
            ${featured.map(renderBusinessCard).join('')}
          </div>
        </div>
      </section>

      <!-- Kelowna Chamber of Commerce Members Ready to Claim -->
      ${
        unclaimedChamber.length
          ? `
      <section class="section section-alt">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Kelowna Chamber of Commerce Members</h2>
              <p>Seeded with logo, name, address, and individual category. Members can verify ownership and unlock full self-serve profiles in minutes.</p>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <a href="/businesses?chamber=1" class="btn btn-ghost btn-sm" data-nav="/businesses?chamber=1">All Chamber Listings</a>
            </div>
          </div>
          <div class="business-grid">
            ${unclaimedChamber.map(renderBusinessCard).join('')}
          </div>
        </div>
      </section>`
          : ''
      }

      <!-- Kelowna & Okanagan Communities -->
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Rooted in Kelowna, Connected Across the Valley</h2>
              <p>Starting with Kelowna as our flagship hub, expanding across every Central, North, and South Okanagan community.</p>
            </div>
            <a href="/communities" class="btn btn-ghost btn-sm" data-nav="/communities">Explore All 9 Communities →</a>
          </div>
          <div class="community-grid">
            ${communities
              .slice(0, 3)
              .map(
                (c) => `
              <a href="/communities/${esc(c.slug)}" class="community-card" data-nav="/communities/${esc(c.slug)}">
                <div class="community-card-media">
                  <img src="${esc(c.heroImage)}" alt="${esc(c.name)}" loading="lazy" />
                  <div class="biz-card-badges">
                    ${c.primary ? '<span class="badge badge-spotlight">Primary Hub</span>' : `<span class="badge badge-featured">${esc(c.region)}</span>`}
                  </div>
                </div>
                <div class="community-card-body">
                  <h3>${esc(c.name)}</h3>
                  <p class="muted-sm">${esc(c.tagline)}</p>
                  <span style="font-size:0.84rem;font-weight:700;color:var(--lake-600);margin-top:auto;">${c.count} active listing${c.count === 1 ? '' : 's'} →</span>
                </div>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- Automated Self-Serve Business CTA -->
      <section class="section section-dark">
        <div class="container" style="display:grid;grid-template-columns:1.2fr 1fr;gap:2rem;align-items:center;" class="cta-split">
          <div>
            <span class="hero-kicker">100% Automated Business Onboarding</span>
            <h2 style="margin-bottom:0.85rem;">Upload Your Own Listing—We Handle the Image Resizing</h2>
            <p style="color:rgba(255,255,255,0.82);max-width:560px;">
              Sign up as a local Okanagan partner or claim your existing Kelowna Chamber listing—every logo is automatically trimmed to a sharp 400×400 WebP square and every cover photo is interactively framed to crisp 16:9 WebP.
            </p>
            <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:1.25rem;">
              <a href="/become-a-partner" class="btn btn-gold" data-nav="/become-a-partner">Create Your Business Listing</a>
              <a href="/businesses?chamber=1" class="btn btn-outline-light" data-nav="/businesses?chamber=1">Claim a Chamber Listing</a>
            </div>
          </div>
          <div style="border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.16);box-shadow:var(--shadow-lg);">
            <img src="/images/kelowna-waterfront.jpg" alt="Kelowna Waterfront Boardwalk" style="width:100%;aspect-ratio:16/10;object-fit:cover;" />
          </div>
        </div>
      </section>
    `;

    document.getElementById('hero-search-form').onsubmit = (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const q = document.getElementById('hs-q').value.trim();
      const cat = document.getElementById('hs-cat').value;
      const comm = document.getElementById('hs-comm').value;
      if (q) params.set('q', q);
      if (cat && cat !== 'all') params.set('category', cat);
      if (comm && comm !== 'all') params.set('community', comm);
      navigate(`/businesses${params.toString() ? '?' + params.toString() : ''}`);
    };
  }

  // ---- Page 2: Business Directory (/businesses) ----
  async function renderDirectory() {
    document.title = 'Kelowna Business Directory — Okanagan Connect';
    const params = new URLSearchParams(window.location.search);
    const filter = {
      q: params.get('q') || '',
      category: params.get('category') || 'all',
      community: params.get('community') || 'all',
      chamber: params.get('chamber') === '1',
    };

    const { activeCategories, communities } = state.bootstrap;

    mainEl.innerHTML = `
      <section class="page-banner">
        <div class="container" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
          <div>
            <h1>Kelowna &amp; Okanagan Business Directory</h1>
            <p>Search verified local partners and Kelowna Chamber of Commerce members by keyword, individual category, or community.</p>
          </div>
          <a href="/become-a-partner" class="btn btn-gold" data-nav="/become-a-partner">+ Add Your Business</a>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="filter-panel">
            <form class="filter-row" id="dir-filter-form">
              <input type="text" id="df-q" value="${esc(filter.q)}" placeholder="Search by business name, service, or street..." />
              <select id="df-cat">
                <option value="all">All Active Categories (${activeCategories.length})</option>
                ${activeCategories.map((c) => `<option value="${esc(c.slug)}" ${filter.category === c.slug ? 'selected' : ''}>${esc(c.name)} (${c.count})</option>`).join('')}
              </select>
              <select id="df-comm">
                <option value="all">All Communities</option>
                ${communities.map((c) => `<option value="${esc(c.name)}" ${filter.community.toLowerCase() === c.name.toLowerCase() ? 'selected' : ''}>${esc(c.name)}${c.count ? ` (${c.count})` : ''}</option>`).join('')}
              </select>
              <button type="submit" class="btn btn-primary">Filter</button>
            </form>

            <div class="filter-toggles">
              <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
                <label style="display:inline-flex;align-items:center;gap:0.45rem;font-size:0.88rem;font-weight:600;cursor:pointer;">
                  <input type="checkbox" id="df-chamber" ${filter.chamber ? 'checked' : ''} />
                  Kelowna Chamber Members Only
                </label>
                <span class="muted-sm" id="dir-count-label">Loading directory...</span>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="df-reset">Reset Filters</button>
            </div>
          </div>

          <div class="category-grid" style="margin-bottom:1.4rem;">
            <button type="button" class="cat-chip ${filter.category === 'all' ? 'active' : ''}" data-cat-pick="all">All Categories</button>
            ${activeCategories
              .map(
                (c) => `
              <button type="button" class="cat-chip ${filter.category === c.slug ? 'active' : ''}" data-cat-pick="${esc(c.slug)}">
                <span>${esc(c.name)}</span>
                <span class="cat-count">${c.count}</span>
              </button>`
              )
              .join('')}
          </div>

          <div id="dir-map" class="map-wrap"></div>
          <div id="dir-results"></div>
        </div>
      </section>
    `;

    async function loadResults() {
      const qs = new URLSearchParams();
      if (filter.q) qs.set('q', filter.q);
      if (filter.category !== 'all') qs.set('category', filter.category);
      if (filter.community !== 'all') qs.set('community', filter.community);
      if (filter.chamber) qs.set('chamber', '1');

      const res = await fetch(`/api/businesses?${qs.toString()}`);
      const data = await res.json();
      const list = data.businesses || [];

      document.getElementById('dir-count-label').textContent = `Showing ${list.length} business${list.length === 1 ? '' : 'es'}`;

      clearMaps();
      initLeafletMap('dir-map', list);

      const container = document.getElementById('dir-results');
      if (list.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <h3>No matching businesses found</h3>
            <p class="muted">Try clearing a filter, or add your Kelowna business to this category right now.</p>
            <div style="display:flex;justify-content:center;gap:0.65rem;">
              <button type="button" class="btn btn-ghost" id="empty-reset">Clear Filters</button>
              <a href="/become-a-partner" class="btn btn-primary" data-nav="/become-a-partner">List Your Business</a>
            </div>
          </div>`;
        const er = document.getElementById('empty-reset');
        if (er) er.onclick = () => navigate('/businesses');
        return;
      }

      container.innerHTML = `<div class="business-grid">${list.map(renderBusinessCard).join('')}</div>`;
    }

    function applyFilterAndPush() {
      const qs = new URLSearchParams();
      if (filter.q) qs.set('q', filter.q);
      if (filter.category !== 'all') qs.set('category', filter.category);
      if (filter.community !== 'all') qs.set('community', filter.community);
      if (filter.chamber) qs.set('chamber', '1');
      window.history.replaceState({}, '', `/businesses${qs.toString() ? '?' + qs.toString() : ''}`);
      document.querySelectorAll('[data-cat-pick]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-cat-pick') === filter.category);
      });
      loadResults();
    }

    document.getElementById('dir-filter-form').onsubmit = (e) => {
      e.preventDefault();
      filter.q = document.getElementById('df-q').value.trim();
      filter.category = document.getElementById('df-cat').value;
      filter.community = document.getElementById('df-comm').value;
      applyFilterAndPush();
    };
    document.getElementById('df-cat').onchange = () => {
      filter.category = document.getElementById('df-cat').value;
      applyFilterAndPush();
    };
    document.getElementById('df-comm').onchange = () => {
      filter.community = document.getElementById('df-comm').value;
      applyFilterAndPush();
    };
    document.getElementById('df-chamber').onchange = () => {
      filter.chamber = document.getElementById('df-chamber').checked;
      applyFilterAndPush();
    };
    document.getElementById('df-reset').onclick = () => navigate('/businesses');
    document.querySelectorAll('[data-cat-pick]').forEach((btn) => {
      btn.onclick = () => {
        filter.category = btn.getAttribute('data-cat-pick');
        document.getElementById('df-cat').value = filter.category;
        applyFilterAndPush();
      };
    });

    await loadResults();
  }

  // ---- Page 3: Business Detail Profile (/businesses/:slug) ----
  async function renderBusinessDetail(slug) {
    const res = await fetch(`/api/businesses/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      mainEl.innerHTML = `<div class="container section"><div class="empty-state"><h2>Business Not Found</h2><a href="/businesses" class="btn btn-primary" data-nav="/businesses">Back to Directory</a></div></div>`;
      return;
    }
    const { business: b, related } = await res.json();
    document.title = `${b.name} (${b.category_name}) — Okanagan Connect`;

    const hasCover = Boolean(b.cover_url);
    const initials = esc(b.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase());
    const ptStatus = getPacificOpenStatus(b.hours);
    const mapsDirUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address || `${b.name} ${b.community} BC`)}`;

    mainEl.innerHTML = `
      <div class="profile-hero-wrap">
        <div class="container">
          <div class="profile-cover ${hasCover ? '' : 'chamber-profile-cover'}">
            ${hasCover ? `<img src="${esc(b.cover_url)}" alt="${esc(b.name)}" />` : ''}
          </div>

          <div class="profile-head-row">
            <div class="profile-identity">
              <div class="profile-logo-lg">
                ${b.logo_url ? `<img src="${esc(b.logo_url)}" alt="${esc(b.name)} logo" />` : `<div class="biz-logo-initials" style="font-size:2rem;">${initials}</div>`}
              </div>
              <div class="profile-title-block">
                <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
                  <a href="/businesses?category=${esc(b.category_slug)}" class="badge badge-category" data-nav="/businesses?category=${esc(b.category_slug)}">${esc(b.category_name)}</a>
                  <span class="badge badge-muted">${esc(b.community)}, BC</span>
                  ${b.is_featured ? '<span class="badge badge-featured">Featured Partner</span>' : ''}
                </div>
                <h1>${esc(b.name)}</h1>
                ${b.tagline ? `<p style="color:var(--ink-700);margin:0;">${esc(b.tagline)}</p>` : ''}
                ${ptStatus ? `<p class="muted-sm" style="margin-top:0.3rem;">Today (${ptStatus.dayName}, PT): <strong>${esc(ptStatus.todayHours)}</strong></p>` : ''}
              </div>
            </div>

            <div style="display:flex;gap:0.55rem;flex-wrap:wrap;padding-top:0.75rem;">
              ${b.phone && isPaidProfile(b) ? `<a href="${toTelHref(b.phone)}" class="btn btn-primary">Call ${esc(b.phone)}</a>` : ''}
              ${b.website ? `<a href="${esc(b.website)}" target="_blank" rel="noopener" class="btn btn-lake">Visit Website ↗</a>` : ''}
              ${!b.is_claimed ? `<a href="/claim/${esc(b.slug)}" class="btn btn-gold" data-nav="/claim/${esc(b.slug)}">Claim This Business</a>` : ''}
            </div>
          </div>
        </div>
      </div>

      <div class="container">
        <div class="profile-grid">
          <div>
            ${
              !b.is_claimed
                ? `
              <div class="card claim-banner-card">
                <h3>Is ${esc(b.name)} Your Business?</h3>
                <p class="muted-sm" style="margin:0.4rem 0 0.9rem;">
                  This Kelowna Chamber of Commerce listing is live and searchable in <strong>${esc(b.category_name)}</strong>. Claim it to add a 16:9 auto-resized cover photo, full description, hours, Special Offers, and quote inquiries.
                </p>
                <a href="/claim/${esc(b.slug)}" class="btn btn-gold btn-sm" data-nav="/claim/${esc(b.slug)}">Claim &amp; Verify Ownership →</a>
              </div>`
                : ''
            }

            <div class="card">
              <h3 style="margin-bottom:0.65rem;">About ${esc(b.name)}</h3>
              <p style="color:var(--ink-700);">
                ${esc(b.description || `${b.name} is listed in ${b.category_name} serving ${b.community}, British Columbia.`)}
              </p>

              ${
                b.cta_buttons?.length
                  ? `<div style="display:flex;gap:0.6rem;flex-wrap:wrap;margin-top:1rem;">
                      ${b.cta_buttons.map((c) => `<a href="${esc(c.url)}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">${esc(c.label)} ↗</a>`).join('')}
                    </div>`
                  : ''
              }

              ${
                b.service_areas?.length
                  ? `<div style="margin-top:1.15rem;padding-top:1rem;border-top:1px solid var(--bg-muted);">
                      <strong style="font-size:0.84rem;color:var(--ink-500);text-transform:uppercase;letter-spacing:0.04em;">Okanagan Service Area</strong>
                      <div style="display:flex;gap:0.45rem;flex-wrap:wrap;margin-top:0.5rem;">
                        ${b.service_areas.map((a) => `<span class="badge badge-muted">${esc(a)}</span>`).join('')}
                      </div>
                    </div>`
                  : ''
              }
            </div>

            ${
              b.promo_offer?.title
                ? `
              <div class="card promo-card">
                <span class="badge badge-chamber" style="margin-bottom:0.5rem;">Special Offer</span>
                <h3>${esc(b.promo_offer.title)}</h3>
                <p style="margin-top:0.4rem;color:var(--ink-700);">${esc(b.promo_offer.details || '')}</p>
                ${b.promo_offer.expires ? `<p class="muted-sm">Valid: ${esc(b.promo_offer.expires)}</p>` : ''}
              </div>`
                : ''
            }

            ${
              b.gallery?.length
                ? `
              <div class="card">
                <h3>Photo Gallery</h3>
                <div class="gallery-grid">
                  ${b.gallery.map((g) => `<a href="${esc(g.url)}" target="_blank" rel="noopener" class="gallery-item"><img src="${esc(g.thumbUrl || g.url)}" alt="${esc(b.name)}" loading="lazy" /></a>`).join('')}
                </div>
              </div>`
                : ''
            }

            <!-- On-Page Quote / Inquiry Lead Form -->
            <div class="card">
              <h3 style="margin-bottom:0.3rem;">Message or Request a Quote from ${esc(b.name)}</h3>
              <p class="muted-sm" style="margin-bottom:1rem;">Inquiries are delivered straight to the business owner's Partner Portal.</p>
              <form id="biz-inquiry-form">
                <div class="form-grid">
                  <div class="form-field">
                    <label for="inq-name">Your Name *</label>
                    <input type="text" id="inq-name" required placeholder="Your full name" />
                  </div>
                  <div class="form-field">
                    <label for="inq-email">Email *</label>
                    <input type="email" id="inq-email" required placeholder="you@example.ca" />
                  </div>
                  <div class="form-field full">
                    <label for="inq-phone">Phone (Optional)</label>
                    <input type="tel" id="inq-phone" placeholder="(250) 555-0100" />
                  </div>
                  <div class="form-field full">
                    <label for="inq-msg">How can they help? *</label>
                    <textarea id="inq-msg" required placeholder="Share details about your project, booking, or question..."></textarea>
                  </div>
                </div>
                <div style="margin-top:0.9rem;">
                  <button type="submit" class="btn btn-primary">Send Message</button>
                </div>
              </form>
            </div>
          </div>

          <!-- Sidebar -->
          <aside>
            <div class="card">
              <h3 style="margin-bottom:0.85rem;">Quick Information</h3>
              <div style="display:grid;gap:0.8rem;font-size:0.92rem;">
                <div>
                  <div class="muted-sm">Address</div>
                  <strong>${b.service_area_only ? `Service-Area Business (${esc(b.community)})` : esc(b.address || `${b.community}, BC`)}</strong>
                  ${
                    !b.service_area_only && b.address
                      ? `<div style="display:flex;gap:0.45rem;margin-top:0.4rem;">
                          <button type="button" class="btn btn-ghost btn-sm" data-copy="${esc(b.address)}">Copy Address</button>
                          <a href="${mapsDirUrl}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm">Directions ↗</a>
                        </div>`
                      : ''
                  }
                </div>
                ${
                  b.phone
                    ? `<div>
                        <div class="muted-sm">Phone</div>
                        ${
                          isPaidProfile(b)
                            ? `<strong><a href="${toTelHref(b.phone)}">${esc(b.phone)}</a></strong>`
                            : `<strong>${esc(b.phone)}</strong>`
                        }
                        <div style="margin-top:0.35rem;"><button type="button" class="btn btn-ghost btn-sm" data-copy="${esc(b.phone)}">Copy Phone</button></div>
                      </div>`
                    : ''
                }
                ${b.email ? `<div><div class="muted-sm">Email</div><a href="mailto:${esc(b.email)}">${esc(b.email)}</a></div>` : ''}
                ${b.website ? `<div><div class="muted-sm">Website</div><a href="${esc(b.website)}" target="_blank" rel="noopener">${esc(b.website)}</a></div>` : ''}
              </div>
            </div>

            ${
              Object.keys(b.hours || {}).length
                ? `
              <div class="card">
                <h3 style="margin-bottom:0.75rem;">Business Hours (PT)</h3>
                <div class="hours-list">
                  ${Object.entries(b.hours)
                    .map(
                      ([day, hrs]) => `
                    <div class="hours-row ${ptStatus?.dayName === day ? 'today' : ''}">
                      <span>${esc(day)}</span>
                      <span>${esc(hrs)}</span>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>`
                : ''
            }

            <div class="card">
              <h3 style="margin-bottom:0.75rem;">Location Map</h3>
              <div id="profile-map" class="map-wrap" style="height:240px;margin-bottom:0;"></div>
            </div>
          </aside>
        </div>

        ${
          related.length
            ? `
          <section style="padding-bottom:3rem;">
            <h2 style="margin-bottom:1.25rem;">More Kelowna &amp; Okanagan Businesses</h2>
            <div class="business-grid">${related.map(renderBusinessCard).join('')}</div>
          </section>`
            : ''
        }
      </div>
    `;

    clearMaps();
    initLeafletMap('profile-map', [b], [b.lat || 49.888, b.lng || -119.496], 14);

    mainEl.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.onclick = async () => {
        try {
          await navigator.clipboard.writeText(btn.getAttribute('data-copy'));
          toast('Copied to clipboard!', 'success');
        } catch {
          toast('Copied.', 'info');
        }
      };
    });

    document.getElementById('biz-inquiry-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const resp = await fetch(`/api/businesses/${encodeURIComponent(slug)}/inquiries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sender_name: document.getElementById('inq-name').value.trim(),
            sender_email: document.getElementById('inq-email').value.trim(),
            sender_phone: document.getElementById('inq-phone').value.trim(),
            message: document.getElementById('inq-msg').value.trim(),
          }),
        });
        const out = await resp.json();
        if (!resp.ok) throw new Error(out.error || 'Could not send message');
        toast(out.message, 'success');
        e.target.reset();
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  // ---- Page 4: Communities (/communities & /communities/:slug) ----
  async function renderCommunities(slug = null) {
    const communities = state.bootstrap.communities || [];

    if (!slug) {
      document.title = 'Kelowna & Okanagan Valley Communities — Okanagan Connect';
      mainEl.innerHTML = `
        <section class="page-banner">
          <div class="container">
            <h1>Kelowna &amp; Okanagan Valley Communities</h1>
            <p>Explore local businesses, Chamber members, and regional highlights across Kelowna and neighbouring Okanagan communities.</p>
          </div>
        </section>
        <section class="section">
          <div class="container">
            <div class="community-grid">
              ${communities
                .map(
                  (c) => `
                <a href="/communities/${esc(c.slug)}" class="community-card" data-nav="/communities/${esc(c.slug)}">
                  <div class="community-card-media">
                    <img src="${esc(c.heroImage)}" alt="${esc(c.name)}" loading="lazy" />
                    <div class="biz-card-badges">
                      ${c.primary ? '<span class="badge badge-spotlight">Flagship Hub</span>' : `<span class="badge badge-featured">${esc(c.region)}</span>`}
                    </div>
                  </div>
                  <div class="community-card-body">
                    <h3>${esc(c.name)}</h3>
                    <p class="muted-sm">${esc(c.tagline)}</p>
                    <span style="font-size:0.85rem;font-weight:700;color:var(--lake-600);margin-top:auto;">${c.count} active listing${c.count === 1 ? '' : 's'} →</span>
                  </div>
                </a>`
                )
                .join('')}
            </div>
          </div>
        </section>
      `;
      return;
    }

    const comm = communities.find((c) => c.slug === slug) || communities[0];
    document.title = `${comm.name}, BC Business Guide — Okanagan Connect`;
    const res = await fetch(`/api/businesses?community=${encodeURIComponent(comm.name)}`);
    const data = await res.json();
    const list = data.businesses || [];

    mainEl.innerHTML = `
      <section class="hero" style="min-height:340px;padding:3rem 0;">
        <img src="${esc(comm.heroImage)}" alt="${esc(comm.name)}" class="hero-bg" />
        <div class="hero-scrim"></div>
        <div class="container hero-content">
          <span class="hero-kicker">${esc(comm.region)}, British Columbia</span>
          <h1>${esc(comm.name)} Local Guide</h1>
          <p class="hero-lead">${esc(comm.tagline)}</p>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            ${comm.highlights.map((h) => `<span class="badge" style="background:rgba(255,255,255,0.16);color:#fff;">${esc(h)}</span>`).join('')}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Businesses in ${esc(comm.name)} (${list.length})</h2>
              <p>Every business is organized in its own dedicated category.</p>
            </div>
            <a href="/become-a-partner" class="btn btn-primary btn-sm" data-nav="/become-a-partner">+ Add a ${esc(comm.name)} Business</a>
          </div>
          ${
            list.length
              ? `<div class="business-grid">${list.map(renderBusinessCard).join('')}</div>`
              : `<div class="empty-state"><h3>Be the first business listed in ${esc(comm.name)}</h3><a href="/become-a-partner" class="btn btn-primary" data-nav="/become-a-partner">Add Your Listing</a></div>`
          }
        </div>
      </section>
    `;
  }

  // ---- Page 5: Login (/login) ----
  function renderLogin() {
    document.title = 'Partner & Admin Login — Okanagan Connect';
    const next = new URLSearchParams(window.location.search).get('next') || '/portal';

    mainEl.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <h1>Partner Portal &amp; Admin Sign In</h1>
          <p>Sign in to manage your Kelowna business listing, upload auto-resized photos, or open the Kelowna Chamber of Commerce Bulk Importer.</p>
        </div>
      </section>
      <section class="section">
        <div class="container" style="max-width:480px;">
          <form class="card" id="login-form">
            <h3 style="margin-bottom:0.85rem;">Sign In</h3>
            <div class="alert-box alert-info" style="font-size:0.84rem;">
              <strong>Admin (Chamber Importer):</strong> admin@okanaganconnect.ca / Okanagan2026!<br />
              <strong>Demo Partner:</strong> partner@okanaganconnect.ca / Partner2026!
            </div>
            <div class="form-field" style="margin-bottom:0.85rem;">
              <label for="lg-email">Email</label>
              <input type="email" id="lg-email" required placeholder="you@business.ca" />
            </div>
            <div class="form-field" style="margin-bottom:1.1rem;">
              <label for="lg-pass">Password</label>
              <input type="password" id="lg-pass" required placeholder="Your password" />
            </div>
            <button type="submit" class="btn btn-primary" style="width:100%;">Sign In</button>
            <p class="muted-sm" style="margin-top:1rem;text-align:center;">
              New Kelowna business? <a href="/become-a-partner" data-nav="/become-a-partner">Create your automated listing here →</a>
            </p>
          </form>
        </div>
      </section>
    `;

    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: document.getElementById('lg-email').value.trim(),
            password: document.getElementById('lg-pass').value,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sign in failed');
        await refreshBootstrap();
        toast(`Welcome back, ${data.user.full_name}!`, 'success');
        navigate(data.user.role === 'admin' && next === '/portal' ? '/admin/import' : next);
      } catch (err) {
        toast(err.message, 'error');
      }
    };
  }

  // ---- Page 6: FAQs (/faqs) ----
  function renderFaqs() {
    document.title = 'FAQs & Automatic Image Resizing — Okanagan Connect';
    mainEl.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <h1>Frequently Asked Questions</h1>
          <p>How Okanagan Connect automates business uploads, resizes every logo and photo automatically, and supports Kelowna Chamber of Commerce members.</p>
        </div>
      </section>
      <section class="section">
        <div class="container" style="max-width:840px;display:grid;gap:1rem;">
          <div class="card">
            <h3>How does automatic image resizing work?</h3>
            <p class="muted">When a business or Chamber admin uploads any PNG, JPG, or phone photo, our server automatically runs it through Sharp: logos are trimmed of extra white margins and padded onto a uniform <strong>400×400 WebP square</strong>, cover banners are interactively framed and cropped to exact <strong>16:9 (1600×900 &amp; 800×450 WebP)</strong> with zero letterboxing, and promotional flyers have their own dedicated Special Offers slot so they never distort directory cards.</p>
          </div>
          <div class="card">
            <h3>Can every Kelowna business go into its own category?</h3>
            <p class="muted">Yes. During self-serve business signup, you can choose an existing category or type any custom category name. New categories are created automatically, and the public directory dynamically displays only categories that contain active businesses—so visitors never click an empty category.</p>
          </div>
          <div class="card">
            <h3>How do Kelowna Chamber of Commerce members claim their listings?</h3>
            <p class="muted">Kelowna Chamber of Commerce members listed in the directory appear with a <strong>Claim Business</strong> button. Click it to create your Partner Portal login—owners whose business email matches their listed website domain are verified automatically, and all other claims are verified promptly by our Kelowna team.</p>
          </div>
          <div class="card">
            <h3>Can businesses edit their own listings anytime?</h3>
            <p class="muted">Yes—once signed up or verified, every business gets instant access to the self-serve <strong>Partner Portal</strong> to update hours, descriptions, categories, Special Offers, and auto-resized images, plus view customer quote requests.</p>
          </div>
        </div>
      </section>
    `;
  }

  // ---- Route Dispatcher ----
  async function renderRoute() {
    clearMaps();
    const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
    updateActiveNav(pathname);

    if (!state.bootstrap) {
      await refreshBootstrap();
    }

    const ctx = getContext();

    if (pathname === '/') {
      await renderHome();
    } else if (pathname === '/businesses') {
      await renderDirectory();
    } else if (pathname.startsWith('/businesses/')) {
      const slug = decodeURIComponent(pathname.slice('/businesses/'.length));
      await renderBusinessDetail(slug);
    } else if (pathname === '/things-to-do') {
      window.OkanaganThingsToDo.renderThingsToDo(mainEl, ctx);
    } else if (pathname === '/community-events') {
      window.OkanaganHubPages.renderCommunityEvents(mainEl, ctx);
    } else if (pathname === '/home-and-living') {
      await window.OkanaganHubPages.renderHomeAndLiving(mainEl, ctx);
    } else if (pathname === '/community-spotlight') {
      window.OkanaganHubPages.renderCommunitySpotlight(mainEl, ctx);
    } else if (pathname === '/communities') {
      await renderCommunities(null);
    } else if (pathname.startsWith('/communities/')) {
      const slug = decodeURIComponent(pathname.slice('/communities/'.length));
      await renderCommunities(slug);
    } else if (pathname === '/become-a-partner') {
      document.title = 'List Your Business — Okanagan Connect';
      window.OkanaganPortalPages.renderBecomePartner(mainEl, ctx);
    } else if (pathname.startsWith('/claim/')) {
      document.title = 'Claim Your Business — Okanagan Connect';
      const slug = decodeURIComponent(pathname.slice('/claim/'.length));
      await window.OkanaganPortalPages.renderClaimPage(mainEl, slug, ctx);
    } else if (pathname === '/portal') {
      document.title = 'Partner Portal — Okanagan Connect';
      await window.OkanaganPortalPages.renderPartnerPortal(mainEl, ctx);
    } else if (pathname === '/admin/import') {
      document.title = 'Kelowna Chamber Bulk Importer — Okanagan Connect';
      await window.OkanaganPortalPages.renderAdminArea(mainEl, 'import', ctx);
    } else if (pathname === '/admin') {
      document.title = 'Admin Console — Okanagan Connect';
      await window.OkanaganPortalPages.renderAdminArea(mainEl, 'admin', ctx);
    } else if (pathname === '/login') {
      renderLogin();
    } else if (pathname === '/faqs') {
      renderFaqs();
    } else {
      navigate('/');
    }
  }

  // Global SPA link interception
  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('explore-dropdown');
    const trigger = document.getElementById('explore-trigger');
    if (dropdown && trigger && !dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
    }
    const link = e.target.closest('a[data-nav]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(link.getAttribute('data-nav'));
  });

  const exploreTrigger = document.getElementById('explore-trigger');
  const exploreDropdown = document.getElementById('explore-dropdown');
  if (exploreTrigger && exploreDropdown) {
    exploreTrigger.onclick = () => {
      const next = !exploreDropdown.classList.contains('open');
      exploreDropdown.classList.toggle('open', next);
      exploreTrigger.setAttribute('aria-expanded', String(next));
    };
  }

  window.addEventListener('popstate', () => renderRoute());

  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileToggle && mobileDrawer) {
    mobileToggle.onclick = () => {
      const next = mobileDrawer.hidden;
      mobileDrawer.hidden = !next;
      mobileToggle.setAttribute('aria-expanded', String(next));
    };
  }

  renderRoute();
})();
