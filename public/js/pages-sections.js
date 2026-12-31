/* Dedicated Okanagan Connect Hub Pages:
   - /community-events (Festivals, markets and local events — starting with January across all 9 communities)
   - /home-and-living (Contractors, real estate and professional services — powered by live directory data)
   - /community-spotlight (Charities, nonprofits and local stories + community nomination form)
*/
window.OkanaganHubPages = (() => {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  // =========================================================================
  // 1. COMMUNITY EVENTS (/community-events) — Starting with January (5 per community)
  // =========================================================================
  const JANUARY_EVENTS_BY_COMMUNITY = [
    {
      community: 'Kelowna',
      slug: 'kelowna',
      region: 'Central Okanagan',
      blurb: 'Winter culinary festivals, indoor farmers’ markets, Rockets hockey nights, and downtown cultural evenings.',
      items: [
        {
          title: 'Dine Around Okanagan — Kelowna Edition',
          type: 'Food & Festival',
          schedule: 'Mid-January – Early February',
          location: 'Participating Kelowna Restaurants',
          desc: 'Three-course set menus paired with BC VQA wines, craft beers, and ciders across dozens of Kelowna restaurants celebrating Okanagan hospitality.',
        },
        {
          title: 'Kelowna Farmers’ & Crafters’ Winter Market',
          type: 'Market',
          schedule: 'Saturdays in January, 9:00 AM – 1:00 PM',
          location: 'Parkinson Recreation Centre, Kelowna',
          desc: 'Indoor Saturday winter market featuring local Okanagan greenhouse produce, baked sourdough, honey, preserves, and handmade artisan goods.',
        },
        {
          title: 'Kelowna Rockets WHL Home Games',
          type: 'Live Sports & Community',
          schedule: 'Select Fridays & Saturdays in January',
          location: 'Prospera Place, 1223 Water St, Kelowna',
          desc: 'Pack the arena downtown to cheer on the Kelowna Rockets during exciting Western Hockey League matchups all month long.',
        },
        {
          title: 'Kelowna Community Theatre Winter Concert Series',
          type: 'Arts & Performance',
          schedule: 'Select Evenings in January',
          location: '1375 Water St, Kelowna Cultural District',
          desc: 'Touring musicians, Okanagan Symphony Orchestra performances, comedy nights, and live theatre in the heart of downtown Kelowna.',
        },
        {
          title: 'Big White Snowman & Winter Village Weekend Events',
          type: 'Winter Festival',
          schedule: 'Saturdays in January',
          location: 'Big White Village Centre',
          desc: 'Saturday evening fireworks over the slopes, family carnival activities, live music, and alpine village celebrations.',
        },
      ],
    },
    {
      community: 'West Kelowna',
      slug: 'west-kelowna',
      region: 'Central Okanagan',
      blurb: 'Junior A hockey theme nights, fireside wine pairings, Nordic race mornings, and family community recreation.',
      items: [
        {
          title: 'West Kelowna Warriors Home Game Nights',
          type: 'Live Sports & Community',
          schedule: 'Fridays & Saturdays in January',
          location: 'Royal LePage Place, West Kelowna',
          desc: 'Community theme nights, minor-hockey intermissions, and fast-paced BCHL hockey right in Westbank.',
        },
        {
          title: 'Westside Wine Trail Winter Sip & Savour Weekends',
          type: 'Food & Festival',
          schedule: 'Weekends in January',
          location: 'Boucherie Rd Wineries, West Kelowna',
          desc: 'Cozy winter pairings, library vintage pours, and Dine Around Okanagan menus at West Kelowna’s flagship estate wineries.',
        },
        {
          title: 'Telemark Nordic Club Winter Loppet & Community Ski Days',
          type: 'Outdoor Event',
          schedule: 'Select Sundays in January',
          location: 'Telemark Nordic Centre, West Kelowna',
          desc: 'Welcoming cross-country ski clinics, family snowshoe mornings, and seasonal Nordic community races.',
        },
        {
          title: 'Westbank Museum & Local Heritage Talks',
          type: 'Community Gathering',
          schedule: 'Thursdays & Saturdays in January',
          location: '2376 Dobbin Rd, West Kelowna',
          desc: 'Seasonal heritage exhibits, Okanagan pioneer storytelling, and community history afternoons.',
        },
        {
          title: 'Family Sunday Free Skate & Recreation Sessions',
          type: 'Family Event',
          schedule: 'Sundays in January',
          location: 'Jim Lind Arena, West Kelowna',
          desc: 'All-ages indoor public skating sessions with music and family-friendly rink hours.',
        },
      ],
    },
    {
      community: 'Lake Country',
      slug: 'lake-country',
      region: 'Central Okanagan',
      blurb: 'Creekside Theatre live shows, community art openings, indoor winter markets, and Scenic Sip winter weekends.',
      items: [
        {
          title: 'Creekside Theatre January Live Music & Comedy Lineup',
          type: 'Arts & Performance',
          schedule: 'Select Fridays & Saturdays in January',
          location: '10241 Bottom Wood Lake Rd, Lake Country',
          desc: 'Intimate winter concerts, tribute nights, and Canadian stand-up comedy hosted in Lake Country’s community theatre.',
        },
        {
          title: 'Lake Country Art Gallery Winter Exhibition Opening',
          type: 'Arts & Performance',
          schedule: 'Mid-January Opening Reception',
          location: '10356A Bottom Wood Lake Rd, Lake Country',
          desc: 'Meet local Okanagan visual artists, explore new winter installations, and join artist talk nights.',
        },
        {
          title: 'Scenic Sip Winter Tasting Weekends',
          type: 'Food & Festival',
          schedule: 'Saturdays & Sundays in January',
          location: 'Okanagan Centre & Carr’s Landing',
          desc: 'Seasonal winter cellar releases and fireside tasting events at participating Lake Country wineries.',
        },
        {
          title: 'Lake Country Indoor Community Craft & Produce Pop-Up',
          type: 'Market',
          schedule: 'Select Saturdays in January',
          location: 'George Elliot / Winfield Community Hall',
          desc: 'Browse local bakers, small-batch makers, coffee roasters, and winter farm vendors indoors.',
        },
        {
          title: 'Winfield Arena Family New Year Skate & Minor Hockey Tournaments',
          type: 'Live Sports & Community',
          schedule: 'Weekends in January',
          location: 'Winfield Arena, Lake Country',
          desc: 'Cheer on regional youth hockey tournaments and enjoy weekend family skating sessions.',
        },
      ],
    },
    {
      community: 'Peachland',
      slug: 'peachland',
      region: 'Central Okanagan',
      blurb: 'New Year’s Day Polar Bear Swim, live acoustic sessions at the Historic Schoolhouse, and cozy waterfront evenings.',
      items: [
        {
          title: 'Peachland New Year’s Day Polar Bear Swim',
          type: 'Winter Festival',
          schedule: 'January 1, 1:00 PM',
          location: 'Swim Bay, Beach Ave, Peachland',
          desc: 'Kick off the year with a beloved Okanagan tradition—plunge into crisp Okanagan Lake alongside neighbours, costumes, and warm refreshments.',
        },
        {
          title: 'Peachland Community Arts Council Winter Gallery Showcase',
          type: 'Arts & Performance',
          schedule: 'Wednesdays – Sundays in January',
          location: 'Peachland Historic Schoolhouse, 5684 Beach Ave',
          desc: 'Rotating winter fine art showings, creative workshops, and local maker pop-ups overlooking the water.',
        },
        {
          title: 'Beach Avenue Live Acoustic & Trivia Nights',
          type: 'Community Gathering',
          schedule: 'Weekly Evenings in January',
          location: 'Downtown Beach Ave Pubs & Bistros',
          desc: 'Support local musicians and gather with friends for neighbourhood trivia and live winter acoustic sets.',
        },
        {
          title: 'Peachland 50+ Activity Centre Community Socials & Markets',
          type: 'Market',
          schedule: 'Select Saturdays in January',
          location: '5672 Beach Ave, Peachland',
          desc: 'Community pancake breakfasts, winter craft sales, and welcoming social events in downtown Peachland.',
        },
        {
          title: 'Guided Winter Birding & Hardy Falls Walk',
          type: 'Outdoor Event',
          schedule: 'Select Sundays in January',
          location: 'Hardy Falls & Peachland Waterfront',
          desc: 'Community nature walks spotting wintering bald eagles and frozen creek cascades along the shoreline.',
        },
      ],
    },
    {
      community: 'Vernon',
      slug: 'vernon',
      region: 'North Okanagan',
      blurb: 'SilverStar winter races, Vernon Winter Carnival kick-off events, live theatre, and Vernon Vipers hockey.',
      items: [
        {
          title: 'Vernon Winter Carnival Pre-Events & Kickoff',
          type: 'Winter Festival',
          schedule: 'Late January Lead-In',
          location: 'Downtown Vernon & Polson Park',
          desc: 'Build excitement for one of Western Canada’s largest winter festivals with button launches, ice-sculpture previews, and community socials.',
        },
        {
          title: 'Vernon Vipers BCHL January Home Stand',
          type: 'Live Sports & Community',
          schedule: 'Select Fridays & Saturdays in January',
          location: 'Kal Tire Place, Vernon',
          desc: 'Classic North Okanagan Junior A hockey nights featuring family promotions and local charity jersey evenings.',
        },
        {
          title: 'Vernon Performing Arts Centre Winter Spotlight Series',
          type: 'Arts & Performance',
          schedule: 'Throughout January',
          location: '3800 33 St, Vernon',
          desc: 'Acclaimed Canadian dance, symphony, comedy, and family stage productions all month long.',
        },
        {
          title: 'SilverStar Mountain Torchlight & Night Tube Sessions',
          type: 'Outdoor Event',
          schedule: 'Fridays & Saturdays in January',
          location: 'SilverStar Village, Vernon',
          desc: 'Illuminated ski evenings, cozy village fire pits, and lively après-ski music up on the mountain.',
        },
        {
          title: 'Vernon Indoor Winter Artisan & Food Market',
          type: 'Market',
          schedule: 'Select Saturdays in January',
          location: 'Vernon Recreation Centre / Kal Tire Place North',
          desc: 'Shop North Okanagan farmers, honey producers, specialty bakers, and handcrafted winter gifts.',
        },
      ],
    },
    {
      community: 'Penticton',
      slug: 'penticton',
      region: 'South Okanagan',
      blurb: 'Penticton Vees home games, Dine Around Okanagan South, winter brewery events, and Apex Mountain weekends.',
      items: [
        {
          title: 'Penticton Vees Hockey & SOEC Arena Events',
          type: 'Live Sports & Community',
          schedule: 'Select Evenings in January',
          location: 'South Okanagan Events Centre, Penticton',
          desc: 'Catch powerhouse Penticton Vees games alongside touring concerts and community expos at the SOEC.',
        },
        {
          title: 'Dine Around Okanagan — Penticton & Naramata',
          type: 'Food & Festival',
          schedule: 'Mid-January – Early February',
          location: 'Downtown Penticton & Naramata Bench',
          desc: 'Celebrate South Okanagan chefs with special winter tasting menus paired with local wines and craft beer.',
        },
        {
          title: 'Penticton Winter Craft Beer Taproom Nights',
          type: 'Food & Festival',
          schedule: 'Thursdays – Saturdays in January',
          location: 'Downtown Penticton Breweries',
          desc: 'Seasonal cask releases, live local music, and community trivia nights across Penticton’s walkable brewery district.',
        },
        {
          title: 'Apex Mountain Winter Night Skating & Pond Hockey',
          type: 'Outdoor Event',
          schedule: 'Weekends in January',
          location: 'Apex Mountain Village',
          desc: 'Evening skating under the lights on the 1 km adventure loop plus weekend family snow events.',
        },
        {
          title: 'Penticton Art Gallery Winter Opening & Workshops',
          type: 'Arts & Performance',
          schedule: 'Mid-January',
          location: '199 Marina Way, Penticton',
          desc: 'Winter gallery reception, artist talks, and hands-on weekend art classes overlooking Okanagan Lake.',
        },
      ],
    },
    {
      community: 'Summerland',
      slug: 'summerland',
      region: 'South Okanagan',
      blurb: 'Polar Bear Dip at Sun-Oka Beach, Bottleneck Drive winter tastings, Main Street arts, and family community nights.',
      items: [
        {
          title: 'Summerland New Year’s Polar Bear Dip',
          type: 'Winter Festival',
          schedule: 'January 1, Noon',
          location: 'Sun-Oka Beach / Rotary Beach, Summerland',
          desc: 'Start January with an invigorating community dip into Okanagan Lake followed by warm hot chocolate with neighbours.',
        },
        {
          title: 'Summerland Community Arts Council Winter Exhibit',
          type: 'Arts & Performance',
          schedule: 'Throughout January',
          location: '9525 Main St, Summerland',
          desc: 'Explore winter photography, painting, and pottery exhibitions showcasing talented South Okanagan creators.',
        },
        {
          title: 'Bottleneck Drive Winter Cidery & Winery Pop-Ups',
          type: 'Food & Festival',
          schedule: 'Saturdays in January',
          location: 'Summerland Bench & Prairie Valley',
          desc: 'Mulled craft ciders, winter cellar pours, and local food-truck pairings on sunny winter afternoons.',
        },
        {
          title: 'Summerland Steam Junior B Hockey Nights',
          type: 'Live Sports & Community',
          schedule: 'Fridays & Saturdays in January',
          location: 'Summerland Arena, 8820 Jubilee Rd E',
          desc: 'Small-town hockey spirit at its finest with energetic KIJHL matchups and community fundraisers.',
        },
        {
          title: 'Main Street Cozy Winter Sip & Shop Saturdays',
          type: 'Market',
          schedule: 'Saturdays in January',
          location: 'Downtown Main St & Victoria Rd N, Summerland',
          desc: 'Support independent Summerland boutiques, bakeries, and local cafés hosting winter weekend specials.',
        },
      ],
    },
    {
      community: 'Oliver',
      slug: 'oliver',
      region: 'South Okanagan',
      blurb: 'District Wine Village skating & markets, Venables Theatre live stage shows, and Baldy Mountain powder weekends.',
      items: [
        {
          title: 'District Wine Village Winter Plaza Skating & Pop-Ups',
          type: 'Winter Festival',
          schedule: 'Fridays – Sundays in January',
          location: '100 Enterprise Way, Oliver',
          desc: 'Skate on the outdoor village rink surrounded by artisan wineries, local brewery taps, warm fire tables, and fresh bakery treats.',
        },
        {
          title: 'Venables Theatre January Concert & Film Series',
          type: 'Arts & Performance',
          schedule: 'Select Evenings in January',
          location: '6100 Gala St, Oliver',
          desc: 'Live Canadian music, touring comedy, and curated independent film screenings in Oliver’s modern performing arts theatre.',
        },
        {
          title: 'Baldy Mountain Resort Winter Community Ski Days',
          type: 'Outdoor Event',
          schedule: 'Weekends in January',
          location: 'Baldy Mountain Resort, Oliver',
          desc: 'Friendly South Okanagan ski weekends featuring live lodge music and family snow activities.',
        },
        {
          title: 'Oliver Indoor Winter Makers & Farm Table Market',
          type: 'Market',
          schedule: 'Select Saturdays in January',
          location: 'Oliver Community Centre',
          desc: 'Local bakers, honey growers, preserve makers, and South Okanagan craft artisans gathered indoors.',
        },
        {
          title: 'South Okanagan Chamber & Community Coffee Mornings',
          type: 'Community Gathering',
          schedule: 'Monthly in January',
          location: 'Downtown Oliver',
          desc: 'Connect with local business owners, agricultural growers, and community volunteers over morning coffee.',
        },
      ],
    },
    {
      community: 'Osoyoos',
      slug: 'osoyoos',
      region: 'South Okanagan',
      blurb: 'Osoyoos Coyotes hockey, Nk’Mip winter cultural programming, lakeside community markets, and South Okanagan wine dinners.',
      items: [
        {
          title: 'Osoyoos Coyotes KIJHL Hockey Home Games',
          type: 'Live Sports & Community',
          schedule: 'Select Fridays & Saturdays in January',
          location: 'Sun Bowl Arena, Osoyoos',
          desc: 'Cheer on the Osoyoos Coyotes during lively January home games with strong small-town community energy.',
        },
        {
          title: 'Nk’Mip Desert Cultural Centre Winter Guided Talks',
          type: 'Arts & Performance',
          schedule: 'Select Days in January',
          location: '1000 Rancher Creek Rd, Osoyoos',
          desc: 'Learn Syilx Okanagan stories, desert ecology, and Indigenous heritage through engaging indoor exhibits and guided programs.',
        },
        {
          title: 'Osoyoos Winter Winemaker Dinners & Fireside Tastings',
          type: 'Food & Festival',
          schedule: 'Select Weekends in January',
          location: 'Osoyoos Lakeside Resorts & Black Sage Bench',
          desc: 'Multi-course seasonal Okanagan pairings celebrating South Okanagan vintages and local chefs.',
        },
        {
          title: 'Osoyoos Art Gallery Winter Showcase & Artist Social',
          type: 'Arts & Performance',
          schedule: 'Mid-January',
          location: '8713 Main St, Osoyoos',
          desc: 'Browse fine art, photography, and sculpture by South Okanagan artists in the heart of Main Street.',
        },
        {
          title: 'Sonora Community Centre Winter Wellness & Craft Fair',
          type: 'Market',
          schedule: 'Select Saturdays in January',
          location: '8505 68 Ave, Osoyoos',
          desc: 'Indoor community workshops, local artisan booths, and winter fitness classes for residents and snowbirds.',
        },
      ],
    },
  ];

  const EVENT_TYPES = ['All Events', 'Winter Festival', 'Market', 'Food & Festival', 'Arts & Performance', 'Live Sports & Community', 'Outdoor Event', 'Community Gathering', 'Family Event'];

  function renderCommunityEvents(root) {
    document.title = 'Community Events in the Okanagan (January) — Festivals, Markets & Local Events | Okanagan Connect';
    let selectedCommunity = 'all';
    let selectedType = 'All Events';

    function draw() {
      const filtered = JANUARY_EVENTS_BY_COMMUNITY
        .filter((c) => selectedCommunity === 'all' || c.slug === selectedCommunity)
        .map((c) => ({
          ...c,
          items: selectedType === 'All Events' ? c.items : c.items.filter((i) => i.type === selectedType),
        }))
        .filter((c) => c.items.length > 0);

      const totalShowing = filtered.reduce((sum, c) => sum + c.items.length, 0);

      root.innerHTML = `
        <section class="hero hero-compact">
          <img src="/images/okanagan-events-hero.webp" alt="Okanagan winter community market and local festival along Kelowna waterfront" class="hero-bg" width="1600" height="900" fetchpriority="high" decoding="async" />
          <div class="hero-scrim"></div>
          <div class="container hero-content">
            <span class="hero-kicker">Okanagan Connect Calendar · January</span>
            <h1>Community Events — Festivals, Markets &amp; Local Events</h1>
            <p class="hero-lead">
              Discover what’s happening this January across Kelowna and every Okanagan Valley community—from winter markets and Dine Around Okanagan to live hockey, theatre, and local festivals.
            </p>
            <div class="month-pills" role="tablist" aria-label="Event Guide Months">
              <span class="month-pill active" role="tab" aria-selected="true">January · 45 Local Events</span>
              <span class="month-pill upcoming" role="tab" aria-selected="false">February (Next)</span>
              <span class="month-pill upcoming" role="tab" aria-selected="false">March (Next)</span>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="filter-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;">
                <div>
                  <h2 style="font-size:1.45rem;">January Events Across All 9 Communities</h2>
                  <p class="muted-sm">Showing <strong>${totalShowing}</strong> January event${totalShowing === 1 ? '' : 's'} across <strong>${filtered.length}</strong> communit${filtered.length === 1 ? 'y' : 'ies'}.</p>
                </div>
                ${
                  selectedCommunity !== 'all' || selectedType !== 'All Events'
                    ? `<button type="button" class="btn btn-ghost btn-sm" id="ev-reset">Show All 45 January Events</button>`
                    : ''
                }
              </div>

              <div style="margin-bottom:0.85rem;">
                <div class="muted-sm" style="font-weight:700;margin-bottom:0.45rem;text-transform:uppercase;letter-spacing:0.04em;font-size:0.75rem;">Filter by Community</div>
                <div class="category-grid">
                  <button type="button" class="cat-chip ${selectedCommunity === 'all' ? 'active' : ''}" data-ev-comm="all">
                    All 9 Communities <span class="cat-count">45</span>
                  </button>
                  ${JANUARY_EVENTS_BY_COMMUNITY.map(
                    (c) => `
                    <button type="button" class="cat-chip ${selectedCommunity === c.slug ? 'active' : ''}" data-ev-comm="${esc(c.slug)}">
                      ${esc(c.community)} <span class="cat-count">5</span>
                    </button>`
                  ).join('')}
                </div>
              </div>

              <div style="padding-top:0.8rem;border-top:1px solid var(--bg-muted);">
                <div class="muted-sm" style="font-weight:700;margin-bottom:0.45rem;text-transform:uppercase;letter-spacing:0.04em;font-size:0.75rem;">Filter by Event Type</div>
                <div class="category-grid">
                  ${EVENT_TYPES.map(
                    (t) => `<button type="button" class="cat-chip ${selectedType === t ? 'active' : ''}" data-ev-type="${esc(t)}">${esc(t)}</button>`
                  ).join('')}
                </div>
              </div>
            </div>

            ${
              filtered.length === 0
                ? `<div class="empty-state">
                    <h3>No events match that filter</h3>
                    <button type="button" class="btn btn-primary btn-sm" id="ev-empty-reset">Reset Filters</button>
                  </div>`
                : filtered
                    .map(
                      (group) => `
                <section class="ttd-community-block" id="events-${esc(group.slug)}">
                  <div class="ttd-community-head">
                    <div>
                      <span class="badge badge-category" style="margin-bottom:0.4rem;">${esc(group.region)} · January Events</span>
                      <h2>${esc(group.community)} — January Festivals, Markets &amp; Events</h2>
                      <p class="muted">${esc(group.blurb)}</p>
                    </div>
                    <a href="/things-to-do" class="btn btn-ghost btn-sm" data-nav="/things-to-do">Things to Do in ${esc(group.community)} →</a>
                  </div>

                  <div class="ttd-grid">
                    ${group.items
                      .map(
                        (item, idx) => `
                      <article class="ttd-card">
                        <div class="ttd-card-top">
                          <span class="ttd-num">${idx + 1}</span>
                          <span class="badge badge-muted">${esc(item.type)}</span>
                        </div>
                        <h3>${esc(item.title)}</h3>
                        <p class="muted-sm" style="font-weight:700;color:var(--pine-600);">${esc(item.schedule)}</p>
                        <p class="ttd-desc">${esc(item.desc)}</p>
                        <div class="ttd-loc">${esc(item.location)}</div>
                      </article>`
                      )
                      .join('')}
                  </div>
                </section>`
                    )
                    .join('')
            }

            <div class="card" style="margin-top:2.25rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;background:var(--navy-900);color:#ffffff;border-color:var(--navy-900);">
              <div>
                <h2 style="color:#ffffff;font-size:1.55rem;margin-bottom:0.35rem;">Hosting a Kelowna or Okanagan Community Event?</h2>
                <p style="color:rgba(255,255,255,0.86);margin:0;">Email your festival, market, or fundraiser details to <a href="mailto:support@okanaganconnect.ca" style="color:hsl(38, 92%, 75%);font-weight:700;">support@okanaganconnect.ca</a> to be featured in our monthly calendar.</p>
              </div>
              <a href="mailto:support@okanaganconnect.ca?subject=Submit%20Okanagan%20Community%20Event" class="btn btn-gold">Submit an Event</a>
            </div>
          </div>
        </section>
      `;

      root.querySelectorAll('[data-ev-comm]').forEach((btn) => {
        btn.onclick = () => { selectedCommunity = btn.getAttribute('data-ev-comm'); draw(); };
      });
      root.querySelectorAll('[data-ev-type]').forEach((btn) => {
        btn.onclick = () => { selectedType = btn.getAttribute('data-ev-type'); draw(); };
      });
      const r = document.getElementById('ev-reset') || document.getElementById('ev-empty-reset');
      if (r) r.onclick = () => { selectedCommunity = 'all'; selectedType = 'All Events'; draw(); };
    }

    draw();
  }

  // =========================================================================
  // 2. HOME & LIVING (/home-and-living) — Contractors, Real Estate & Professional Services
  // =========================================================================
  async function renderHomeAndLiving(root, ctx) {
    document.title = 'Home & Living in Kelowna & the Okanagan — Contractors, Real Estate & Professional Services | Okanagan Connect';

    const res = await fetch('/api/businesses');
    const data = await res.json();
    const allBiz = data.businesses || [];

    const GROUPS = [
      {
        id: 'real-estate',
        title: 'Real Estate & Lakefront Living',
        desc: 'Trusted Kelowna Realtors helping buyers and sellers navigate Okanagan neighbourhoods, waterfront properties, condos, and relocations.',
        match: (b) => /real-estate|realtor|mortgage|property/i.test(`${b.category_slug} ${b.category_name}`),
      },
      {
        id: 'contractors',
        title: 'Home Contractors, Outdoor Living & Trades',
        desc: 'Verified Okanagan specialists for pools & spas, landscaping & irrigation, house cleaning, lawn care, weed control, and energy building science.',
        match: (b) =>
          /pool|spa|clean|lawn|landscap|irrig|weed|energy|plumb|hvac|roof|electr|build|home|contract|paint|renovat/i.test(
            `${b.category_slug} ${b.category_name}`
          ),
      },
      {
        id: 'professional',
        title: 'Professional & Business Services',
        desc: 'Kelowna digital marketing, websites, AI & SEO specialists, and local professional advisors helping Okanagan businesses grow.',
        match: (b) =>
          /market|seo|web|ai|account|legal|law|insur|financ|consult|dental|health|advis/i.test(
            `${b.category_slug} ${b.category_name}`
          ) && !/energy/i.test(b.category_slug),
      },
    ];

    let activeGroup = 'all';

    function draw() {
      const grouped = GROUPS.map((g) => ({
        ...g,
        businesses: allBiz.filter(g.match),
      })).filter((g) => activeGroup === 'all' || g.id === activeGroup);

      root.innerHTML = `
        <section class="hero hero-compact">
          <img src="/images/okanagan-home-living-hero.webp" alt="Modern custom Okanagan lakeview home in Kelowna British Columbia" class="hero-bg" width="1600" height="900" fetchpriority="high" decoding="async" />
          <div class="hero-scrim"></div>
          <div class="container hero-content">
            <span class="hero-kicker">Kelowna &amp; Okanagan Valley Home Guide</span>
            <h1>Home &amp; Living — Contractors, Real Estate &amp; Professional Services</h1>
            <p class="hero-lead">
              Find trusted local Kelowna Realtors, backyard pool &amp; landscaping pros, residential cleaners, energy advisors, and professional service providers—all with verified profiles and direct click-to-call access.
            </p>
            <div class="hero-actions">
              <a href="/businesses" class="btn btn-gold" data-nav="/businesses">Open Full Map Directory</a>
              <a href="/become-a-partner" class="btn btn-outline-light" data-nav="/become-a-partner">List Your Home Service</a>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="filter-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.75rem;">
                <div>
                  <h2 style="font-size:1.45rem;">Browse Home &amp; Living Specialists</h2>
                  <p class="muted-sm">Automatically synced with live Okanagan Connect partner listings.</p>
                </div>
                <a href="/become-a-partner" class="btn btn-primary btn-sm" data-nav="/become-a-partner">+ Add Your Business</a>
              </div>
              <div class="category-grid">
                <button type="button" class="cat-chip ${activeGroup === 'all' ? 'active' : ''}" data-hl-group="all">
                  All Home &amp; Living <span class="cat-count">${allBiz.length}</span>
                </button>
                ${GROUPS.map((g) => {
                  const cnt = allBiz.filter(g.match).length;
                  return `<button type="button" class="cat-chip ${activeGroup === g.id ? 'active' : ''}" data-hl-group="${g.id}">
                    ${esc(g.title)} <span class="cat-count">${cnt}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>

            ${grouped
              .map(
                (g) => `
              <section class="ttd-community-block">
                <div class="ttd-community-head">
                  <div>
                    <span class="badge badge-category" style="margin-bottom:0.4rem;">${g.businesses.length} Local Specialist${g.businesses.length === 1 ? '' : 's'}</span>
                    <h2>${esc(g.title)}</h2>
                    <p class="muted">${esc(g.desc)}</p>
                  </div>
                  <a href="/businesses" class="btn btn-ghost btn-sm" data-nav="/businesses">Search Directory →</a>
                </div>
                ${
                  g.businesses.length
                    ? `<div class="business-grid">${g.businesses.map(ctx.renderBusinessCard).join('')}</div>`
                    : `<div class="empty-state">
                        <h3>Be the first featured specialist in ${esc(g.title)}</h3>
                        <a href="/become-a-partner" class="btn btn-primary btn-sm" data-nav="/become-a-partner">List Your Business</a>
                      </div>`
                }
              </section>`
              )
              .join('')}
          </div>
        </section>
      `;

      root.querySelectorAll('[data-hl-group]').forEach((btn) => {
        btn.onclick = () => {
          activeGroup = btn.getAttribute('data-hl-group');
          draw();
        };
      });
    }

    draw();
  }

  // =========================================================================
  // 3. COMMUNITY SPOTLIGHT (/community-spotlight) — Charities, Nonprofits & Local Stories
  // =========================================================================
  const SPOTLIGHT_ORGS = [
    {
      name: 'Central Okanagan Food Bank',
      category: 'Food Security Charity',
      community: 'Kelowna & West Kelowna',
      website: 'https://cofoodbank.com/',
      story:
        'Serving thousands of Kelowna and West Kelowna families, seniors, and children every month with nutritious groceries, community food recovery programs, and compassionate support.',
      howToHelp: 'Donate non-perishable items, sponsor a monthly food hamper, or volunteer at the Ellis St warehouse.',
    },
    {
      name: 'KGH Foundation (Kelowna General Hospital)',
      category: 'Healthcare Nonprofit',
      community: 'Kelowna & Interior BC',
      website: 'https://www.kghfoundation.com/',
      story:
        'Funding world-class medical equipment, cardiac care, mental health initiatives, and JoeAnna’s House—keeping Okanagan families close together while loved ones receive care at Kelowna General Hospital.',
      howToHelp: 'Support seasonal giving campaigns, volunteer at hospital auxiliaries, or host a community fundraiser.',
    },
    {
      name: 'Mamas for Mamas — Kelowna',
      category: 'Family & Poverty Relief',
      community: 'Kelowna & Okanagan',
      website: 'https://www.mamasformamas.org/',
      story:
        'Founded in Kelowna, Mamas for Mamas provides a barrier-free Karma Market, mental health referrals, and essential clothing, baby gear, and dignity-first support for mothers and caregivers in need.',
      howToHelp: 'Donate gently used kids’ clothing and essentials at the Kelowna hub or sponsor a local family.',
    },
    {
      name: 'Okanagan Humane Society',
      category: 'Animal Rescue Charity',
      community: 'Kelowna & Okanagan Valley',
      website: 'https://okanaganhumanesociety.com/',
      story:
        '100% volunteer-driven local charity rescuing, rehabilitating, and rehoming abandoned, injured, and stray pets across the Okanagan while providing low-income spay/neuter assistance.',
      howToHelp: 'Apply to foster a pet in Kelowna, adopt a rescued animal, or contribute toward emergency vet care.',
    },
    {
      name: 'Habitat for Humanity Okanagan',
      category: 'Affordable Housing Nonprofit',
      community: 'Kelowna, West Kelowna, Vernon & Penticton',
      website: 'https://www.habitatforhumanityokanagan.ca/',
      story:
        'Building safe, affordable homes alongside hard-working Okanagan families and operating local ReStores in Kelowna, West Kelowna, Vernon, and Penticton that divert quality building materials from landfills.',
      howToHelp: 'Shop or donate furniture & renovations supplies at your local ReStore or sign up for a build day.',
    },
    {
      name: 'Kelowna Women’s Shelter',
      category: 'Community Safety & Support',
      community: 'Kelowna & Central Okanagan',
      website: 'https://kelownawomensshelter.ca/',
      story:
        'Providing safe emergency transition housing, 24/7 crisis support, counselling, and thrift-store community programming for women and children rebuilding lives free from domestic abuse.',
      howToHelp: 'Donate or shop at the Kelowna Women’s Shelter Thrift Store on Ellis St or donate directly online.',
    },
    {
      name: 'Okanagan Rail Trail Initiative',
      category: 'Trails & Conservation',
      community: 'Kelowna, Lake Country & Vernon',
      website: 'https://okanaganrailtrail.ca/',
      story:
        'A landmark grassroots community effort that helped preserve and develop the 50 km waterfront rail corridor linking Kelowna, Lake Country, and Vernon for generations of cyclists and walkers.',
      howToHelp: 'Join trail stewardship days, follow trail etiquette, and support ongoing corridor enhancements.',
    },
    {
      name: 'Community Foundation of the South Okanagan Similkameen',
      category: 'Regional Philanthropy',
      community: 'Penticton, Summerland, Oliver & Osoyoos',
      website: 'https://www.cfso.net/',
      story:
        'Connecting generous donors with vital local charities, youth scholarships, arts programs, and grassroots neighbourhood grants throughout the South Okanagan.',
      howToHelp: 'Contribute to regional community funds or nominate a South Okanagan grassroots project.',
    },
    {
      name: 'North Okanagan Hospice Society',
      category: 'Compassionate Care Charity',
      community: 'Vernon & North Okanagan',
      website: 'https://nohs.ca/',
      story:
        'Delivering dignified palliative care at Hospice House in Vernon alongside free community grief, bereavement, and caregiver support services for families across the North Okanagan.',
      howToHelp: 'Volunteer, attend seasonal community fundraising events, or make an in-memoriam contribution.',
    },
  ];

  function renderCommunitySpotlight(root, ctx) {
    document.title = 'Community Spotlight — Okanagan Charities, Nonprofits & Local Stories | Okanagan Connect';
    let selectedCat = 'All Causes';
    const cats = ['All Causes', ...new Set(SPOTLIGHT_ORGS.map((o) => o.category))];

    function draw() {
      const list =
        selectedCat === 'All Causes'
          ? SPOTLIGHT_ORGS
          : SPOTLIGHT_ORGS.filter((o) => o.category === selectedCat);

      root.innerHTML = `
        <section class="hero hero-compact">
          <img src="/images/okanagan-spotlight-hero.webp" alt="Okanagan community volunteers gathering in sunlit Kelowna lakeside park" class="hero-bg" width="1600" height="900" fetchpriority="high" decoding="async" />
          <div class="hero-scrim"></div>
          <div class="container hero-content">
            <span class="hero-kicker">Giving Back Across the Valley</span>
            <h1>Community Spotlight — Charities, Nonprofits &amp; Local Stories</h1>
            <p class="hero-lead">
              Celebrating the registered charities, grassroots nonprofits, and everyday neighbours making Kelowna and the Okanagan Valley a warmer, stronger place to call home.
            </p>
            <div class="hero-actions">
              <a href="#nominate-story" class="btn btn-gold">Nominate a Nonprofit or Local Story</a>
              <a href="/businesses" class="btn btn-outline-light" data-nav="/businesses">Support Local Businesses</a>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="filter-panel">
              <div style="margin-bottom:0.75rem;">
                <h2 style="font-size:1.45rem;">Featured Okanagan Charities &amp; Nonprofits</h2>
                <p class="muted-sm">Every organization below serves residents across Kelowna and the Okanagan Valley.</p>
              </div>
              <div class="category-grid">
                ${cats
                  .map(
                    (c) => `<button type="button" class="cat-chip ${selectedCat === c ? 'active' : ''}" data-sp-cat="${esc(c)}">${esc(c)}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="business-grid">
              ${list
                .map(
                  (org) => `
                <article class="card" style="margin:0;display:flex;flex-direction:column;gap:0.65rem;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                    <span class="badge badge-chamber">${esc(org.category)}</span>
                    <span class="muted-sm" style="font-weight:600;">${esc(org.community)}</span>
                  </div>
                  <h3 style="font-size:1.18rem;">${esc(org.name)}</h3>
                  <p class="ttd-desc">${esc(org.story)}</p>
                  <div style="background:var(--bg-canvas);border:1px solid var(--border);border-radius:10px;padding:0.75rem 0.9rem;font-size:0.85rem;color:var(--ink-700);margin-top:auto;">
                    <strong style="color:var(--navy-900);">How to Support:</strong> ${esc(org.howToHelp)}
                  </div>
                  <div style="margin-top:0.35rem;">
                    <a href="${esc(org.website)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Visit Organization ↗</a>
                  </div>
                </article>`
                )
                .join('')}
            </div>

            <div class="card" id="nominate-story" style="margin-top:2.5rem;max-width:820px;margin-inline:auto;">
              <h2 style="font-size:1.6rem;margin-bottom:0.35rem;">Nominate a Local Charity, Nonprofit or Okanagan Story</h2>
              <p class="muted" style="margin-bottom:1.25rem;">Know an inspiring volunteer, fundraiser, or nonprofit in Kelowna or the Okanagan Valley? Share their story and our team at <strong>support@okanaganconnect.ca</strong> will feature them—free of charge.</p>
              <form id="spotlight-nomination-form">
                <div class="form-grid">
                  <div class="form-field">
                    <label for="sp-org">Organization or Person’s Name *</label>
                    <input type="text" id="sp-org" required placeholder="e.g. Kelowna Community Fridge" />
                  </div>
                  <div class="form-field">
                    <label for="sp-comm">Okanagan Community *</label>
                    <input type="text" id="sp-comm" required value="Kelowna" placeholder="Kelowna, Vernon, Penticton..." />
                  </div>
                  <div class="form-field">
                    <label for="sp-your-name">Your Name *</label>
                    <input type="text" id="sp-your-name" required placeholder="Your full name" />
                  </div>
                  <div class="form-field">
                    <label for="sp-your-email">Your Email *</label>
                    <input type="email" id="sp-your-email" required placeholder="you@example.ca" />
                  </div>
                  <div class="form-field full">
                    <label for="sp-web">Website or Social Page (Optional)</label>
                    <input type="url" id="sp-web" placeholder="https://..." />
                  </div>
                  <div class="form-field full">
                    <label for="sp-story">Tell Us Their Story &amp; How Locals Can Help *</label>
                    <textarea id="sp-story" required placeholder="Share why this charity, nonprofit, or local story deserves to be spotlighted..."></textarea>
                  </div>
                </div>
                <div style="margin-top:1rem;">
                  <button type="submit" class="btn btn-primary">Submit Community Nomination</button>
                </div>
              </form>
            </div>
          </div>
        </section>
      `;

      root.querySelectorAll('[data-sp-cat]').forEach((btn) => {
        btn.onclick = () => {
          selectedCat = btn.getAttribute('data-sp-cat');
          draw();
        };
      });

      const form = document.getElementById('spotlight-nomination-form');
      if (form) {
        form.onsubmit = async (e) => {
          e.preventDefault();
          try {
            const resp = await fetch('/api/community/nominate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                organization: document.getElementById('sp-org').value.trim(),
                community: document.getElementById('sp-comm').value.trim(),
                submitter_name: document.getElementById('sp-your-name').value.trim(),
                submitter_email: document.getElementById('sp-your-email').value.trim(),
                website: document.getElementById('sp-web').value.trim(),
                story: document.getElementById('sp-story').value.trim(),
              }),
            });
            const out = await resp.json();
            if (!resp.ok) throw new Error(out.error || 'Could not submit nomination');
            ctx.toast(out.message, 'success');
            form.reset();
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }
    }

    draw();
  }

  return {
    renderCommunityEvents,
    renderHomeAndLiving,
    renderCommunitySpotlight,
  };
})();
