/* Things to Do — Attractions, Recreation & Activities by Month & Okanagan Community */
window.OkanaganThingsToDo = (() => {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const MONTHS = [
    { id: 'january', label: 'January', season: 'Winter Season', active: true },
    { id: 'february', label: 'February', season: 'Coming Soon', active: false },
    { id: 'march', label: 'March', season: 'Coming Soon', active: false },
  ];

  const JANUARY_BY_COMMUNITY = [
    {
      community: 'Kelowna',
      slug: 'kelowna',
      region: 'Central Okanagan',
      blurb: 'Lakeside winter skating, champagne powder skiing just up Highway 33, cozy downtown galleries, and fireside tastings.',
      items: [
        {
          title: 'Stuart Park Outdoor Ice Skating Rink',
          type: 'Ice Skating',
          location: '1430 Water St, Downtown Kelowna',
          desc: 'Glide beside Okanagan Lake on Kelowna’s iconic free outdoor rink with a warming fire pit, evening lights, and convenient on-site skate rentals.',
        },
        {
          title: 'Big White Ski Resort — Powder Skiing & Snow Tubing',
          type: 'Skiing & Snow',
          location: '5315 Big White Rd (55 min from Kelowna)',
          desc: 'Experience legendary Okanagan champagne powder across 119 runs, night skiing, Mega Snow Coaster tubing lanes, and cozy village dining.',
        },
        {
          title: 'Kelowna Art Gallery & Cultural District Stroll',
          type: 'Arts & Culture',
          location: '1315 Water St & Ellis St, Downtown Kelowna',
          desc: 'Escape the winter chill across walkable downtown cultural stops including the Kelowna Art Gallery, Okanagan Heritage Museum, and Rotary Centre for the Arts.',
        },
        {
          title: 'Knox Mountain Park Winter Hike & Lake Overlook',
          type: 'Trails & Outdoors',
          location: '450 Knox Mountain Dr, Kelowna',
          desc: 'Take a crisp January walk up Paul’s Tomb or Apex Trail for panoramic winter views over Okanagan Lake and the snow-dusted valley hills.',
        },
        {
          title: 'Kelowna Winter Wine & Craft Brewery Trail',
          type: 'Food & Drink',
          location: 'North End Brewery District & South Kelowna',
          desc: 'Enjoy unhurried January tastings at North End craft breweries and cideries or warm fireside flights at Kelowna’s hillside wineries.',
        },
      ],
    },
    {
      community: 'West Kelowna',
      slug: 'west-kelowna',
      region: 'Central Okanagan',
      blurb: 'Groomed Nordic trails above the lake, peaceful Westside Wine Trail cellar tastings, and exciting Junior A hockey nights.',
      items: [
        {
          title: 'Telemark Nordic Club — Cross-Country Skiing & Snowshoeing',
          type: 'Skiing & Snow',
          location: 'Glenrosa / Crystal Mountain Rd, West Kelowna',
          desc: 'Explore over 50 km of groomed classic and skate-ski trails plus dedicated forest snowshoe loops and equipment rentals just 20 minutes above town.',
        },
        {
          title: 'Westside Wine Trail Fireside Tastings',
          type: 'Food & Drink',
          location: 'Boucherie Rd & Mount Boucherie Bench',
          desc: 'Discover quiet January cellar visits, winter barrel tastings, and lakeview tasting rooms without summer crowds along Boucherie Road.',
        },
        {
          title: 'Gellatly Nut Farm & Waterfront Boardwalk Walk',
          type: 'Trails & Outdoors',
          location: '2375 Whitworth Rd, West Kelowna',
          desc: 'Stroll beneath heritage walnut orchards and along the peaceful Okanagan Lake shoreline boardwalk with scenic winter mountain views.',
        },
        {
          title: 'Glen Canyon Regional Park Frozen Waterfalls',
          type: 'Trails & Outdoors',
          location: 'Brown Rd & Gellatly Rd, West Kelowna',
          desc: 'Follow wooden bridges and canyon staircases along Powers Creek to admire crisp January ice formations and forested creek views.',
        },
        {
          title: 'West Kelowna Warriors BCHL Hockey at Royal LePage Place',
          type: 'Sports & Recreation',
          location: '2760 Cameron Rd, West Kelowna',
          desc: 'Cheer on the West Kelowna Warriors during lively January home games or lace up for indoor public skating next door at Jim Lind Arena.',
        },
      ],
    },
    {
      community: 'Lake Country',
      slug: 'lake-country',
      region: 'Central Okanagan',
      blurb: 'Three-lake winter viewpoints, Scenic Sip off-season wineries, flat lakeside rail-trail walks, and intimate live theatre.',
      items: [
        {
          title: 'Scenic Sip Winter Winery Experiences',
          type: 'Food & Drink',
          location: 'Okanagan Centre & Carr’s Landing Bench',
          desc: 'Enjoy relaxed January tastings and vineyard views overlooking Okanagan Lake at Lake Country’s boutique Scenic Sip estates.',
        },
        {
          title: 'Okanagan Rail Trail Winter Walk & Fat Biking',
          type: 'Trails & Outdoors',
          location: 'Pelmewash Parkway along Wood & Kalamalka Lakes',
          desc: 'Walk, jog, or fat-bike the scenic level lakeside corridor connecting Wood Lake and turquoise Kalamalka Lake.',
        },
        {
          title: 'Spion Kop Trailhead Snowshoe & Three-Lake Panorama',
          type: 'Skiing & Snow',
          location: 'Pelmewash Pkwy Trailhead, Lake Country',
          desc: 'Bundle up or strap on snowshoes for sweeping winter ridge vistas overlooking Okanagan, Wood, and Kalamalka lakes all at once.',
        },
        {
          title: 'Creekside Theatre Live Concerts & Comedy Nights',
          type: 'Arts & Culture',
          location: '10241 Bottom Wood Lake Rd, Lake Country',
          desc: 'Catch intimate January live music, stand-up comedy, and touring Canadian performers inside Lake Country’s cozy community theatre.',
        },
        {
          title: 'Winfield Arena Public Skating & Family Shinny',
          type: 'Ice Skating',
          location: '9830 Bottom Wood Lake Rd, Lake Country',
          desc: 'Warm up with family-friendly indoor skating sessions, drop-in shinny, and weekend community hockey games in Winfield.',
        },
      ],
    },
    {
      community: 'Peachland',
      slug: 'peachland',
      region: 'Central Okanagan',
      blurb: 'Quiet Beach Avenue waterfront strolls, ice-framed Hardy Falls cascades, heritage museums, and cozy lakeside cafés.',
      items: [
        {
          title: 'Beach Avenue Lakeside Winter Promenade',
          type: 'Trails & Outdoors',
          location: 'Beach Ave Waterfront, Peachland',
          desc: 'Take an unhurried January walk along Peachland’s scenic shoreline walkway with bald eagle spotting, Swim Bay views, and warm café stops.',
        },
        {
          title: 'Hardy Falls Regional Park Frozen Waterfall Walk',
          type: 'Trails & Outdoors',
          location: 'Hardy St off Hwy 97, Peachland',
          desc: 'Enjoy an easy, family-friendly winter creekside trail crossing rustic footbridges to the dramatic ice-framed cascade of Hardy Falls.',
        },
        {
          title: 'Pincushion Mountain Winter Summit Hike',
          type: 'Trails & Outdoors',
          location: 'Ponderosa Dr Trailhead, Peachland',
          desc: 'Climb Peachland’s signature local trail (bring microspikes in January) for panoramic winter views stretching north and south along Okanagan Lake.',
        },
        {
          title: 'Peachland Historic Schoolhouse & Visitor Gallery',
          type: 'Arts & Culture',
          location: '5684 Beach Ave, Peachland',
          desc: 'Step inside the restored 1908 primary schoolhouse featuring local Okanagan artists, historic exhibits, and a warm lakeside community hub.',
        },
        {
          title: 'Peachland Museum & Okanagan Model Railway',
          type: 'Arts & Culture',
          location: '5890 Beach Ave, Peachland',
          desc: 'Explore Peachland’s pioneering orchard history inside the octagonal heritage church and view the detailed Kettle Valley Railway model display.',
        },
      ],
    },
    {
      community: 'Vernon',
      slug: 'vernon',
      region: 'North Okanagan',
      blurb: 'World-class alpine and Nordic skiing at SilverStar & Sovereign Lake, turquoise Kal Lake walks, and lively winter arts.',
      items: [
        {
          title: 'SilverStar Mountain Resort — Alpine Skiing & Village Skating',
          type: 'Skiing & Snow',
          location: '123 Shortt St, Silver Star Mountain (25 min from Vernon)',
          desc: 'Ski 132 runs from a colourful Victorian-style village, skate outdoors on Brewer’s Pond, or ride the Tube Town lanes under twinkling lights.',
        },
        {
          title: 'Sovereign Lake Nordic Club',
          type: 'Skiing & Snow',
          location: '250 Sovereign Lake Rd, Vernon',
          desc: 'Glide across one of Canada’s premier cross-country ski destinations with over 50 km of groomed trails, snowshoe loops, and reliable January snow.',
        },
        {
          title: 'Kalamalka Lake Provincial Park Winter Loop',
          type: 'Trails & Outdoors',
          location: 'Kidston Rd, Coldstream / Vernon',
          desc: 'Hike Cosens Bay and Rattlesnake Point trails for crisp winter sunshine over Kalamalka Lake’s famous emerald and blue waters.',
        },
        {
          title: 'Vernon & District Performing Arts Centre & Art Gallery',
          type: 'Arts & Culture',
          location: '3800 33 St & 3228 31 Ave, Vernon',
          desc: 'Spend a cozy winter afternoon browsing contemporary exhibitions at the Vernon Public Art Gallery followed by an evening concert or theatre performance.',
        },
        {
          title: 'Vernon Vipers BCHL Hockey at Kal Tire Place',
          type: 'Sports & Recreation',
          location: '3445 43 Ave, Vernon',
          desc: 'Experience high-energy January Junior A hockey nights with the Vernon Vipers or join community skating sessions at Kal Tire Place.',
        },
      ],
    },
    {
      community: 'Penticton',
      slug: 'penticton',
      region: 'South Okanagan',
      blurb: 'High-elevation skiing & forest skating at Apex Mountain, craft brewery taprooms, KVR trails, and Penticton Vees hockey.',
      items: [
        {
          title: 'Apex Mountain Resort — Skiing & 1 km Forest Skating Loop',
          type: 'Skiing & Snow',
          location: '324 Strayhorse Rd (35 min from Penticton)',
          desc: 'Carve dry Okanagan powder by day and skate through a magical 1 km lit forest ice loop by night, complete with tubing and an outdoor hockey rink.',
        },
        {
          title: 'Nickel Plate Nordic Centre',
          type: 'Skiing & Snow',
          location: 'Apex Mountain Rd, Penticton',
          desc: 'Enjoy high-altitude cross-country skiing and peaceful snowshoe trails with deep January snowpack and a welcoming day lodge.',
        },
        {
          title: 'Penticton Craft Brewery & Taproom Trail',
          type: 'Food & Drink',
          location: 'Downtown Penticton & Ellis St',
          desc: 'Warm up along Canada’s Craft Beer Capital corridor with winter porters, stouts, and fireside bites at locally owned Penticton breweries.',
        },
        {
          title: 'Kettle Valley Rail (KVR) Trail & Naramata Bench Walk',
          type: 'Trails & Outdoors',
          location: 'Vancouver Pl Trailhead, Penticton',
          desc: 'Walk the scenic historic rail bed overlooking Okanagan Lake and winter-dormant Naramata Bench vineyards in crisp winter air.',
        },
        {
          title: 'Penticton Art Gallery & South Okanagan Events Centre',
          type: 'Arts & Culture',
          location: '199 Marina Way & 853 Eckhardt Ave W, Penticton',
          desc: 'Explore rotating winter art exhibitions along Marina Way and catch a Penticton Vees hockey game or arena concert at the SOEC.',
        },
      ],
    },
    {
      community: 'Summerland',
      slug: 'summerland',
      region: 'South Okanagan',
      blurb: 'Volcanic summit views, Bottleneck Drive winter cideries and wineries, hilltop heritage gardens, and cozy Main Street culture.',
      items: [
        {
          title: 'Giant’s Head Mountain Park Winter Trail',
          type: 'Trails & Outdoors',
          location: 'Milne Rd, Summerland',
          desc: 'Hike the scenic winding trail up Summerland’s iconic volcanic cone for 360-degree January views of Okanagan Lake and valley orchards.',
        },
        {
          title: 'Bottleneck Drive Winter Cideries & Wineries',
          type: 'Food & Drink',
          location: 'Summerland Bench & Prairie Valley',
          desc: 'Taste craft apple ciders, small-batch spirits, and estate wines at welcoming Bottleneck Drive tasting rooms open for the winter season.',
        },
        {
          title: 'Summerland Ornamental Gardens Winter Stroll',
          type: 'Trails & Outdoors',
          location: '4200 Hwy 97 S, Summerland',
          desc: 'Wander peaceful snow-dusted heritage gardens perched above Trout Creek Canyon with dramatic winter views across Okanagan Lake.',
        },
        {
          title: 'Summerland Museum & Art Gallery on Main Street',
          type: 'Arts & Culture',
          location: '9521 Wharton St & 9525 Main St, Summerland',
          desc: 'Discover Summerland’s orchard and Kettle Valley Railway heritage alongside curated winter exhibitions by South Okanagan artists.',
        },
        {
          title: 'Summerland Aquatic Centre & Arena Ice Skating',
          type: 'Sports & Recreation',
          location: '13205 Kelly Ave & 8820 Jubilee Rd E, Summerland',
          desc: 'Enjoy a warm indoor swim, hot tub, and sauna session or glide on the ice during January public skating hours.',
        },
      ],
    },
    {
      community: 'Oliver',
      slug: 'oliver',
      region: 'South Okanagan',
      blurb: 'Uncrowded powder at Baldy Mountain, skating & tastings at District Wine Village, mild river walks, and live theatre.',
      items: [
        {
          title: 'Baldy Mountain Resort — Uncrowded Interior Powder Skiing',
          type: 'Skiing & Snow',
          location: '2680 Mt Baldy Rd (45 min east of Oliver)',
          desc: 'Enjoy relaxed, lift-line-free skiing, snowboarding, and snowshoeing on one of BC’s highest-elevation family ski resorts.',
        },
        {
          title: 'District Wine Village — Winter Tastings & Plaza Skating',
          type: 'Food & Drink',
          location: '100 Enterprise Way, Oliver',
          desc: 'Visit Canada’s first true wine village for artisan wineries, craft beer, bakery treats, and festive winter skating in the central plaza.',
        },
        {
          title: 'Okanagan River International Hike & Bike Path',
          type: 'Trails & Outdoors',
          location: 'Riverside Access, Oliver',
          desc: 'Take advantage of milder South Okanagan January days on the flat, paved riverside trail ideal for winter walking and birdwatching.',
        },
        {
          title: 'Golden Mile & Black Sage Bench Winter Cellar Visits',
          type: 'Food & Drink',
          location: 'Hwy 97 & Black Sage Rd, Oliver',
          desc: 'Book intimate winter wine tastings in Canada’s Wine Capital with direct winemaker hospitality and quiet vineyard vistas.',
        },
        {
          title: 'Venables Theatre Live Performances & Oliver Museum',
          type: 'Arts & Culture',
          location: '6100 Gala St & 474 School Ave, Oliver',
          desc: 'Enjoy touring musicians, indie film screenings, and community theatre at Venables Theatre paired with local history at the Oliver Museum.',
        },
      ],
    },
    {
      community: 'Osoyoos',
      slug: 'osoyoos',
      region: 'South Okanagan',
      blurb: 'Canada’s mildest Okanagan winter, Indigenous desert culture at Nk’Mip, scenic mountain lookouts, and lakeside relaxation.',
      items: [
        {
          title: 'Nk’Mip Desert Cultural Centre — Exhibits & Winter Trails',
          type: 'Arts & Culture',
          location: '1000 Rancher Creek Rd, Osoyoos',
          desc: 'Explore the award-winning rammed-earth cultural centre celebrating Osoyoos Indian Band heritage and Canada’s unique pocket desert.',
        },
        {
          title: 'Spotted Lake & Anarchist Mountain Winter Overlook',
          type: 'Trails & Outdoors',
          location: 'Hwy 3 East & West, Osoyoos',
          desc: 'Take a scenic winter drive to view mineral-rich Spotted Lake and the panoramic Anarchist Mountain lookout high above Osoyoos Lake.',
        },
        {
          title: 'Osoyoos Lake Waterfront & Pioneer Walkway',
          type: 'Trails & Outdoors',
          location: 'Lakeshore Dr & Gyro Beach, Osoyoos',
          desc: 'Enjoy sunny, snow-light South Okanagan January afternoons strolling along the calm lakeside promenade and Main Street cafés.',
        },
        {
          title: 'Osoyoos Desert Model Railroad & Art Gallery',
          type: 'Arts & Culture',
          location: '11611 115 St & 8713 Main St, Osoyoos',
          desc: 'Marvel at one of North America’s largest miniature model railway layouts and browse winter exhibitions by local South Okanagan artists.',
        },
        {
          title: 'South Okanagan Winter Wine & Lakeside Spa Retreat',
          type: 'Food & Drink',
          location: 'Osoyoos Bench & Lakeshore Resorts',
          desc: 'Unwind with unhurried winter estate wine tastings, lakeside resort dining, and rejuvenating January wellness spa treatments.',
        },
      ],
    },
  ];

  const ALL_TYPES = ['All Activities', 'Skiing & Snow', 'Ice Skating', 'Trails & Outdoors', 'Food & Drink', 'Arts & Culture', 'Sports & Recreation'];

  function renderThingsToDo(root) {
    document.title = 'Things to Do in the Okanagan (January) — Attractions, Recreation & Activities | Okanagan Connect';

    let selectedCommunity = 'all';
    let selectedType = 'All Activities';

    function draw() {
      const filteredCommunities = JANUARY_BY_COMMUNITY
        .filter((c) => selectedCommunity === 'all' || c.slug === selectedCommunity)
        .map((c) => ({
          ...c,
          items:
            selectedType === 'All Activities'
              ? c.items
              : c.items.filter((it) => it.type === selectedType),
        }))
        .filter((c) => c.items.length > 0);

      const totalShowing = filteredCommunities.reduce((sum, c) => sum + c.items.length, 0);

      root.innerHTML = `
        <section class="hero hero-compact">
          <img src="/images/okanagan-january-hero.webp" alt="Okanagan Lake and snow-dusted Kelowna hillsides in January" class="hero-bg" width="1600" height="900" fetchpriority="high" decoding="async" />
          <div class="hero-scrim"></div>
          <div class="container hero-content">
            <span class="hero-kicker">Monthly Okanagan Activity Guide · January</span>
            <h1>Things to Do — Attractions, Recreation &amp; Activities</h1>
            <p class="hero-lead">
              Start your year across the Okanagan Valley. Explore 5 curated January attractions, winter recreation spots, and local activities in each of our 9 Okanagan communities—from Kelowna to Osoyoos.
            </p>
            <div class="month-pills" role="tablist" aria-label="Activity Guide Months">
              ${MONTHS.map(
                (m) => `
                <span class="month-pill ${m.active ? 'active' : 'upcoming'}" role="tab" aria-selected="${m.active ? 'true' : 'false'}">
                  ${esc(m.label)}${m.active ? ' · 45 Activities' : ' (Next)'}
                </span>`
              ).join('')}
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="filter-panel">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.85rem;">
                <div>
                  <h2 style="font-size:1.45rem;">January Across All 9 Okanagan Communities</h2>
                  <p class="muted-sm">Showing <strong>${totalShowing}</strong> January activity${totalShowing === 1 ? '' : ' ideas'} across <strong>${filteredCommunities.length}</strong> communit${filteredCommunities.length === 1 ? 'y' : 'ies'}.</p>
                </div>
                ${
                  selectedCommunity !== 'all' || selectedType !== 'All Activities'
                    ? `<button type="button" class="btn btn-ghost btn-sm" id="ttd-reset">Show All 45 January Activities</button>`
                    : ''
                }
              </div>

              <div style="margin-bottom:0.85rem;">
                <div class="muted-sm" style="font-weight:700;margin-bottom:0.45rem;text-transform:uppercase;letter-spacing:0.04em;font-size:0.75rem;">Filter by Community</div>
                <div class="category-grid">
                  <button type="button" class="cat-chip ${selectedCommunity === 'all' ? 'active' : ''}" data-ttd-comm="all">
                    All 9 Communities <span class="cat-count">45</span>
                  </button>
                  ${JANUARY_BY_COMMUNITY.map(
                    (c) => `
                    <button type="button" class="cat-chip ${selectedCommunity === c.slug ? 'active' : ''}" data-ttd-comm="${esc(c.slug)}">
                      ${esc(c.community)} <span class="cat-count">5</span>
                    </button>`
                  ).join('')}
                </div>
              </div>

              <div style="padding-top:0.8rem;border-top:1px solid var(--bg-muted);">
                <div class="muted-sm" style="font-weight:700;margin-bottom:0.45rem;text-transform:uppercase;letter-spacing:0.04em;font-size:0.75rem;">Filter by Activity Type</div>
                <div class="category-grid">
                  ${ALL_TYPES.map(
                    (t) => `
                    <button type="button" class="cat-chip ${selectedType === t ? 'active' : ''}" data-ttd-type="${esc(t)}">
                      ${esc(t)}
                    </button>`
                  ).join('')}
                </div>
              </div>
            </div>

            ${
              filteredCommunities.length === 0
                ? `<div class="empty-state">
                    <h3>No activities match that combination</h3>
                    <p class="muted">Try choosing "All Activities" or another Okanagan community.</p>
                    <button type="button" class="btn btn-primary btn-sm" id="ttd-empty-reset">Reset Filters</button>
                  </div>`
                : filteredCommunities
                    .map(
                      (group) => `
                <section class="ttd-community-block" id="january-${esc(group.slug)}">
                  <div class="ttd-community-head">
                    <div>
                      <span class="badge badge-category" style="margin-bottom:0.4rem;">${esc(group.region)} · January Top ${group.items.length}</span>
                      <h2>${esc(group.community)} — Things to Do in January</h2>
                      <p class="muted">${esc(group.blurb)}</p>
                    </div>
                    <a href="/businesses?community=${encodeURIComponent(group.community)}" class="btn btn-ghost btn-sm" data-nav="/businesses?community=${encodeURIComponent(group.community)}">
                      ${esc(group.community)} Businesses →
                    </a>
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
                <h2 style="color:#ffffff;font-size:1.55rem;margin-bottom:0.35rem;">Own an Attraction, Winery, Tour or Local Venue?</h2>
                <p style="color:rgba(255,255,255,0.85);margin:0;">List your Kelowna or Okanagan business on Okanagan Connect so visitors planning their month find you right alongside local activities.</p>
              </div>
              <a href="/become-a-partner" class="btn btn-gold" data-nav="/become-a-partner">List Your Business</a>
            </div>
          </div>
        </section>
      `;

      root.querySelectorAll('[data-ttd-comm]').forEach((btn) => {
        btn.onclick = () => {
          selectedCommunity = btn.getAttribute('data-ttd-comm');
          draw();
        };
      });
      root.querySelectorAll('[data-ttd-type]').forEach((btn) => {
        btn.onclick = () => {
          selectedType = btn.getAttribute('data-ttd-type');
          draw();
        };
      });
      const reset = document.getElementById('ttd-reset') || document.getElementById('ttd-empty-reset');
      if (reset) {
        reset.onclick = () => {
          selectedCommunity = 'all';
          selectedType = 'All Activities';
          draw();
        };
      }
    }

    draw();
  }

  return { renderThingsToDo, JANUARY_BY_COMMUNITY };
})();
