/* Self-Serve Business Onboarding, Partner Portal, Verified Claim Flow, and Kelowna Chamber Bulk Importer */
window.OkanaganPortalPages = (() => {
  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const TIERS = [
    {
      id: 'free',
      name: 'Free Listing',
      price: '$0',
      period: '/ year',
      desc: 'Get listed in Kelowna with your core Name, Address, Phone & own category.',
      features: ['Own business category', 'Name, address & phone', 'Kelowna map pin', 'Upgrade anytime'],
    },
    {
      id: 'basic',
      name: 'Basic Partner',
      price: '$199',
      period: 'CAD / yr',
      desc: 'Complete business profile with auto-resized logo, 16:9 cover photo & hours.',
      features: ['Auto-resized logo & 16:9 cover', 'Business description & hours', 'Website & click-to-call', 'Self-serve Partner Portal'],
    },
    {
      id: 'standard',
      name: 'Standard Partner',
      price: '$399',
      period: 'CAD / yr',
      desc: 'Stand out in Kelowna search with gallery photos, Special Offers & custom CTAs.',
      features: ['Priority directory sort', 'Up to 5 auto-resized gallery photos', 'Dedicated Special Offers slot', '2 custom CTA buttons + leads'],
    },
    {
      id: 'premium',
      name: 'Premium Partner',
      price: '$699',
      period: 'CAD / yr',
      desc: 'Maximum visibility in the Featured strip, top sort order & video showcase.',
      features: ['Top directory & Featured placement', 'Up to 10 gallery photos + video', '4 custom CTA buttons', 'Direct quote inquiry inbox'],
    },
  ];

  // ---- 1. Automated Self-Serve Business Onboarding (/become-a-partner) ----
  function renderBecomePartner(root, ctx) {
    const state = {
      step: 1,
      tier: 'standard',
      addon_homepage_spotlight: false,
      account_name: ctx.user?.full_name || '',
      account_email: ctx.user?.email || '',
      account_password: '',
      name: '',
      tagline: '',
      category: '',
      community: 'Kelowna',
      address: '',
      phone: '',
      website: '',
      service_area_only: false,
      is_chamber_member: true,
      description: '',
      logo_url: '',
      logo_meta: null,
      cover_url: '',
      cover_thumb_url: '',
      cover_meta: null,
      gallery: [],
      promo_offer: { title: '', details: '', imageUrl: '', expires: '' },
      hours: {
        Monday: '9:00 AM – 5:00 PM',
        Tuesday: '9:00 AM – 5:00 PM',
        Wednesday: '9:00 AM – 5:00 PM',
        Thursday: '9:00 AM – 5:00 PM',
        Friday: '9:00 AM – 5:00 PM',
        Saturday: 'Closed',
        Sunday: 'Closed',
      },
    };

    const categoriesList = ctx.bootstrap.allCategories || [];
    const communitiesList = ctx.bootstrap.communities || [];

    function draw() {
      const catOptions = categoriesList
        .map((c) => `<option value="${esc(c.name)}"></option>`)
        .join('');
      const commOptions = communitiesList
        .map(
          (c) =>
            `<option value="${esc(c.name)}" ${state.community === c.name ? 'selected' : ''}>${esc(c.name)}</option>`
        )
        .join('');

      root.innerHTML = `
        <section class="page-banner">
          <div class="container">
            <h1>List Your Business on Okanagan Connect</h1>
            <p>100% automated self-serve onboarding for Kelowna &amp; Okanagan businesses. Put your business in its exact category, upload any logo or photo—our system automatically crops, resizes, and optimizes every image to WebP—and go live in minutes.</p>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="wizard-steps">
              <div class="wizard-step ${state.step === 1 ? 'active' : state.step > 1 ? 'done' : ''}">1. Plan &amp; Account</div>
              <div class="wizard-step ${state.step === 2 ? 'active' : state.step > 2 ? 'done' : ''}">2. Business &amp; Category</div>
              <div class="wizard-step ${state.step === 3 ? 'active' : state.step > 3 ? 'done' : ''}">3. Auto-Resized Media</div>
              <div class="wizard-step ${state.step === 4 ? 'active' : ''}">4. Hours &amp; Publish Live</div>
            </div>

            ${state.step === 1 ? `
              <div class="pricing-grid">
                ${TIERS.map(
                  (t) => `
                  <div class="tier-card ${state.tier === t.id ? 'selected' : ''}" data-select-tier="${t.id}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <h3>${t.name}</h3>
                      ${t.id === 'standard' ? '<span class="badge badge-category">Popular</span>' : ''}
                    </div>
                    <div class="tier-price">${t.price} <span>${t.period}</span></div>
                    <p class="muted-sm">${t.desc}</p>
                    <ul class="tier-features">${t.features.map((f) => `<li>${f}</li>`).join('')}</ul>
                    <button type="button" class="btn ${state.tier === t.id ? 'btn-primary' : 'btn-ghost'} btn-sm" style="margin-top:auto;">
                      ${state.tier === t.id ? 'Selected Plan' : 'Choose ' + t.name}
                    </button>
                  </div>`
                ).join('')}
              </div>

              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem;">
                  <div>
                    <h3>Optional Add-On: Homepage Spotlight</h3>
                    <p class="muted-sm">Feature your business in the full-width Spotlight card on the Okanagan Connect homepage ($99 CAD/mo).</p>
                  </div>
                  <label style="display:inline-flex;align-items:center;gap:0.5rem;font-weight:600;cursor:pointer;">
                    <input type="checkbox" id="wiz-spotlight" ${state.addon_homepage_spotlight ? 'checked' : ''} />
                    Add Homepage Spotlight
                  </label>
                </div>

                ${
                  ctx.user
                    ? `<div class="alert-box alert-success">Signed in as <strong>${esc(ctx.user.full_name)}</strong> (${esc(ctx.user.email)}). Your new listing will be linked automatically to your Partner Portal.</div>`
                    : `
                  <h3 style="margin-bottom:0.75rem;">Create Your Self-Serve Partner Login</h3>
                  <div class="form-grid">
                    <div class="form-field">
                      <label for="wiz-acc-name">Your Full Name *</label>
                      <input type="text" id="wiz-acc-name" value="${esc(state.account_name)}" placeholder="e.g. Jordan Patel" />
                    </div>
                    <div class="form-field">
                      <label for="wiz-acc-email">Business Email *</label>
                      <input type="email" id="wiz-acc-email" value="${esc(state.account_email)}" placeholder="owner@kelownabusiness.ca" />
                    </div>
                    <div class="form-field full">
                      <label for="wiz-acc-pass">Create Password (6+ characters) *</label>
                      <input type="password" id="wiz-acc-pass" value="${esc(state.account_password)}" placeholder="Used to edit your listing anytime in the Partner Portal" />
                    </div>
                  </div>`
                }

                <div style="display:flex;justify-content:flex-end;margin-top:1.35rem;">
                  <button type="button" class="btn btn-primary" id="wiz-next-1">Continue to Business Details →</button>
                </div>
              </div>
            ` : ''}

            ${state.step === 2 ? `
              <div class="card">
                <h3 style="margin-bottom:0.3rem;">Business Information &amp; Custom Category</h3>
                <p class="muted-sm" style="margin-bottom:1.25rem;">Pick an existing category or type a brand-new one—every business can go in its own category.</p>
                <div class="form-grid">
                  <div class="form-field">
                    <label for="wiz-name">Business Name *</label>
                    <input type="text" id="wiz-name" value="${esc(state.name)}" placeholder="e.g. Okanagan Solar & Electric" />
                  </div>
                  <div class="form-field">
                    <label for="wiz-category">Category (Pick or Type Any New Category) *</label>
                    <input type="text" id="wiz-category" list="og-cat-datalist" value="${esc(state.category)}" placeholder="e.g. Landscaping, Wineries, Auto Detailing..." />
                    <datalist id="og-cat-datalist">${catOptions}</datalist>
                    <span class="field-hint">If your category doesn't exist yet, Okanagan Connect creates it automatically.</span>
                  </div>
                  <div class="form-field">
                    <label for="wiz-community">Primary Community *</label>
                    <select id="wiz-community">${commOptions}</select>
                  </div>
                  <div class="form-field">
                    <label for="wiz-address">Street Address (Kelowna / Okanagan) *</label>
                    <input type="text" id="wiz-address" value="${esc(state.address)}" placeholder="e.g. 1420 Pandosy St, Kelowna, BC" />
                  </div>
                  <div class="form-field">
                    <label for="wiz-phone">Phone Number</label>
                    <input type="tel" id="wiz-phone" value="${esc(state.phone)}" placeholder="(250) 555-0199" />
                  </div>
                  <div class="form-field">
                    <label for="wiz-website">Website URL</label>
                    <input type="url" id="wiz-website" value="${esc(state.website)}" placeholder="https://yourbusiness.ca" />
                  </div>
                  <div class="form-field full">
                    <label for="wiz-tagline">Short Tagline</label>
                    <input type="text" id="wiz-tagline" value="${esc(state.tagline)}" placeholder="One-line summary shown under your business name" />
                  </div>
                  <div class="form-field full">
                    <label for="wiz-desc">About Your Business</label>
                    <textarea id="wiz-desc" placeholder="Describe your services, specialties, and Kelowna experience...">${esc(state.description)}</textarea>
                  </div>
                  <div class="form-field">
                    <label style="display:inline-flex;align-items:center;gap:0.5rem;cursor:pointer;">
                      <input type="checkbox" id="wiz-chamber" ${state.is_chamber_member ? 'checked' : ''} />
                      Kelowna Chamber of Commerce Member
                    </label>
                  </div>
                  <div class="form-field">
                    <label style="display:inline-flex;align-items:center;gap:0.5rem;cursor:pointer;">
                      <input type="checkbox" id="wiz-service-only" ${state.service_area_only ? 'checked' : ''} />
                      Service-Area Business (hide street address publicly)
                    </label>
                  </div>
                </div>
                <div style="display:flex;justify-content:space-between;margin-top:1.35rem;">
                  <button type="button" class="btn btn-ghost" id="wiz-back-2">← Back</button>
                  <button type="button" class="btn btn-primary" id="wiz-next-2">Continue to Auto-Resized Images →</button>
                </div>
              </div>
            ` : ''}

            ${state.step === 3 ? `
              <div class="card">
                <h3 style="margin-bottom:0.3rem;">Upload Images — Automatic Resizing &amp; 16:9 Cropping</h3>
                <p class="muted-sm" style="margin-bottom:1.25rem;">Upload any phone photo, PNG, or JPG of any size. Okanagan Connect automatically trims logos to 400×400 WebP, crops covers to exact 16:9 (1600×900 + 800×450), and keeps promotional flyers separate.</p>

                <div class="form-grid">
                  <div class="form-field">
                    <label>Business Logo (Auto-trimmed 400×400 square WebP)</label>
                    <div class="upload-zone" id="wiz-logo-zone">
                      <p class="muted-sm" style="margin-bottom:0.65rem;">Drop logo file or choose image (any size/aspect)</p>
                      <input type="file" id="wiz-logo-input" accept="image/*" />
                      ${
                        state.logo_url
                          ? `<div class="upload-preview-row">
                              <img src="${esc(state.logo_url)}" alt="Logo preview" class="upload-preview-logo" />
                              <div>
                                <strong>Logo Ready</strong>
                                <div class="resize-telemetry">${esc(state.logo_meta?.summary || 'Auto-resized to 400×400 WebP')}</div>
                              </div>
                            </div>`
                          : ''
                      }
                    </div>
                  </div>

                  <div class="form-field">
                    <label>Cover Banner (Interactive 16:9 Crop → 1600×900 WebP)</label>
                    <div class="upload-zone" id="wiz-cover-zone">
                      <p class="muted-sm" style="margin-bottom:0.65rem;">Choose a photo to frame &amp; auto-resize (zero letterboxing)</p>
                      <input type="file" id="wiz-cover-input" accept="image/*" />
                      ${
                        state.cover_url
                          ? `<div class="upload-preview-row">
                              <img src="${esc(state.cover_thumb_url || state.cover_url)}" alt="Cover preview" class="upload-preview-cover" />
                              <div>
                                <strong>16:9 Cover Ready</strong>
                                <div class="resize-telemetry">${esc(state.cover_meta?.summary || 'Auto-resized 16:9 WebP')}</div>
                              </div>
                            </div>`
                          : ''
                      }
                    </div>
                  </div>

                  <div class="form-field full">
                    <label>Optional Special Offer / Promo Flyer (Kept Separate From Cover Photo)</label>
                    <div class="form-grid">
                      <input type="text" id="wiz-promo-title" value="${esc(state.promo_offer.title)}" placeholder="Special Offer headline (e.g. 15% Off First Visit for Kelowna Residents)" />
                      <input type="text" id="wiz-promo-details" value="${esc(state.promo_offer.details)}" placeholder="Offer details or redemption instructions" />
                    </div>
                  </div>
                </div>

                <div style="display:flex;justify-content:space-between;margin-top:1.35rem;">
                  <button type="button" class="btn btn-ghost" id="wiz-back-3">← Back</button>
                  <button type="button" class="btn btn-primary" id="wiz-next-3">Continue to Hours &amp; Publish →</button>
                </div>
              </div>
            ` : ''}

            ${state.step === 4 ? `
              <div class="card">
                <h3 style="margin-bottom:0.3rem;">Business Hours &amp; Instant Publish</h3>
                <p class="muted-sm" style="margin-bottom:1.25rem;">Review your weekly hours (Pacific Time) and publish straight to Okanagan Connect.</p>
                <div class="form-grid">
                  ${Object.keys(state.hours)
                    .map(
                      (day) => `
                    <div class="form-field">
                      <label for="wiz-hr-${day}">${day}</label>
                      <input type="text" id="wiz-hr-${day}" data-day="${day}" value="${esc(state.hours[day])}" />
                    </div>`
                    )
                    .join('')}
                </div>
                <div class="alert-box alert-info" style="margin-top:1.25rem;">
                  <strong>Instant Automated Publish:</strong> Plan: <strong>${esc(state.tier.toUpperCase())}</strong> · Category: <strong>${esc(state.category)}</strong> · Community: <strong>${esc(state.community)}</strong>. Stripe checkout hooks are built in; in this preview environment your listing activates immediately so you can test the full self-serve flow.
                </div>
                <div style="display:flex;justify-content:space-between;margin-top:1.35rem;">
                  <button type="button" class="btn btn-ghost" id="wiz-back-4">← Back</button>
                  <button type="button" class="btn btn-gold btn-lg" id="wiz-publish">Publish Listing Live Now</button>
                </div>
              </div>
            ` : ''}
          </div>
        </section>
      `;

      // Bind Step 1
      root.querySelectorAll('[data-select-tier]').forEach((el) => {
        el.onclick = () => {
          state.tier = el.getAttribute('data-select-tier');
          draw();
        };
      });
      const spotCb = document.getElementById('wiz-spotlight');
      if (spotCb) spotCb.onchange = () => (state.addon_homepage_spotlight = spotCb.checked);

      const next1 = document.getElementById('wiz-next-1');
      if (next1) {
        next1.onclick = () => {
          if (!ctx.user) {
            state.account_name = document.getElementById('wiz-acc-name').value.trim();
            state.account_email = document.getElementById('wiz-acc-email').value.trim();
            state.account_password = document.getElementById('wiz-acc-pass').value;
            if (!state.account_name || !state.account_email || state.account_password.length < 6) {
              ctx.toast('Please fill in your name, business email, and a 6+ character password.', 'error');
              return;
            }
          }
          state.step = 2;
          draw();
        };
      }

      // Bind Step 2
      const saveStep2 = () => {
        state.name = document.getElementById('wiz-name').value.trim();
        state.category = document.getElementById('wiz-category').value.trim();
        state.community = document.getElementById('wiz-community').value;
        state.address = document.getElementById('wiz-address').value.trim();
        state.phone = document.getElementById('wiz-phone').value.trim();
        state.website = document.getElementById('wiz-website').value.trim();
        state.tagline = document.getElementById('wiz-tagline').value.trim();
        state.description = document.getElementById('wiz-desc').value.trim();
        state.is_chamber_member = document.getElementById('wiz-chamber').checked;
        state.service_area_only = document.getElementById('wiz-service-only').checked;
      };
      const back2 = document.getElementById('wiz-back-2');
      if (back2) back2.onclick = () => { saveStep2(); state.step = 1; draw(); };
      const next2 = document.getElementById('wiz-next-2');
      if (next2) {
        next2.onclick = () => {
          saveStep2();
          if (!state.name || !state.category) {
            ctx.toast('Business name and category are required.', 'error');
            return;
          }
          state.step = 3;
          draw();
        };
      }

      // Bind Step 3 (Automatic Image Resizing!)
      const logoInput = document.getElementById('wiz-logo-input');
      if (logoInput) {
        logoInput.onchange = async () => {
          const file = logoInput.files[0];
          if (!file) return;
          try {
            ctx.toast('Auto-trimming & resizing logo to 400×400 WebP...', 'info');
            const img = await window.OkanaganMedia.uploadImage(file, 'logo');
            if (img) {
              state.logo_url = img.url;
              state.logo_meta = img;
              ctx.toast(img.summary, 'success');
              draw();
            }
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }

      const coverInput = document.getElementById('wiz-cover-input');
      if (coverInput) {
        coverInput.onchange = async () => {
          const file = coverInput.files[0];
          if (!file) return;
          try {
            const img = await window.OkanaganMedia.uploadImage(file, 'cover', { interactive: true });
            if (img) {
              state.cover_url = img.url;
              state.cover_thumb_url = img.thumbUrl;
              state.cover_meta = img;
              ctx.toast(img.summary, 'success');
              draw();
            }
          } catch (err) {
            ctx.toast(err.message, 'error');
          } finally {
            coverInput.value = '';
          }
        };
      }

      const saveStep3 = () => {
        const pt = document.getElementById('wiz-promo-title');
        const pd = document.getElementById('wiz-promo-details');
        if (pt) state.promo_offer.title = pt.value.trim();
        if (pd) state.promo_offer.details = pd.value.trim();
      };
      const back3 = document.getElementById('wiz-back-3');
      if (back3) back3.onclick = () => { saveStep3(); state.step = 2; draw(); };
      const next3 = document.getElementById('wiz-next-3');
      if (next3) next3.onclick = () => { saveStep3(); state.step = 4; draw(); };

      // Bind Step 4
      const saveStep4 = () => {
        root.querySelectorAll('[data-day]').forEach((inp) => {
          state.hours[inp.getAttribute('data-day')] = inp.value.trim();
        });
      };
      const back4 = document.getElementById('wiz-back-4');
      if (back4) back4.onclick = () => { saveStep4(); state.step = 3; draw(); };

      const publishBtn = document.getElementById('wiz-publish');
      if (publishBtn) {
        publishBtn.onclick = async () => {
          saveStep4();
          publishBtn.disabled = true;
          publishBtn.textContent = 'Publishing...';
          try {
            const res = await fetch('/api/partner/onboard', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(state),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Could not publish');
            await ctx.refreshBootstrap();
            ctx.toast(`${data.business.name} is now live in ${data.business.category_name}!`, 'success');
            ctx.navigate(`/businesses/${data.business.slug}`);
          } catch (err) {
            ctx.toast(err.message, 'error');
            publishBtn.disabled = false;
            publishBtn.textContent = 'Publish Listing Live Now';
          }
        };
      }
    }

    draw();
  }

  // ---- 2. Verified "Claim This Business" Flow (/claim/:slug) ----
  async function renderClaimPage(root, slug, ctx) {
    const res = await fetch(`/api/businesses/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      root.innerHTML = `<div class="container section"><div class="empty-state"><h2>Listing Not Found</h2><a href="/businesses" class="btn btn-primary" data-nav="/businesses">Back to Directory</a></div></div>`;
      return;
    }
    const { business } = await res.json();

    root.innerHTML = `
      <section class="page-banner">
        <div class="container">
          <h1>Claim ${esc(business.name)}</h1>
          <p>Verify ownership of this Kelowna listing to unlock live edits, upload auto-resized 16:9 cover photos &amp; galleries, post Special Offers, and receive customer quote inquiries.</p>
        </div>
      </section>

      <section class="section">
        <div class="container" style="max-width:760px;">
          <div class="card" style="margin-bottom:1.25rem;display:flex;align-items:center;gap:1rem;">
            <div class="biz-logo-box" style="width:72px;height:72px;">
              ${business.logo_url ? `<img src="${esc(business.logo_url)}" alt="${esc(business.name)}" />` : `<div class="biz-logo-initials">${esc(business.name.slice(0,2).toUpperCase())}</div>`}
            </div>
            <div>
              <h3>${esc(business.name)}</h3>
              <p class="muted-sm">${esc(business.category_name)} · ${esc(business.address || business.community)}</p>
              ${business.website ? `<p class="muted-sm">Listed website: <strong>${esc(business.website)}</strong> (matching business email auto-verifies instantly!)</p>` : ''}
            </div>
          </div>

          ${
            business.is_claimed
              ? `<div class="alert-box alert-info">This listing has already been claimed by its verified owner. <a href="/businesses/${esc(business.slug)}" data-nav="/businesses/${esc(business.slug)}">View listing →</a></div>`
              : `
          <form class="card" id="claim-form">
            <h3 style="margin-bottom:0.85rem;">Ownership Verification &amp; Partner Login</h3>
            <div class="form-grid">
              ${
                ctx.user
                  ? `<div class="form-field full"><div class="alert-box alert-success">Signed in as <strong>${esc(ctx.user.full_name)}</strong> (${esc(ctx.user.email)}).</div></div>`
                  : `
                <div class="form-field">
                  <label for="cl-name">Your Full Name *</label>
                  <input type="text" id="cl-name" required placeholder="Owner or authorized manager" />
                </div>
                <div class="form-field">
                  <label for="cl-pass">Create Partner Password (6+ chars) *</label>
                  <input type="password" id="cl-pass" required minlength="6" placeholder="Create password for Partner Portal" />
                </div>`
              }
              <div class="form-field">
                <label for="cl-email">Business Email *</label>
                <input type="email" id="cl-email" required value="${esc(ctx.user?.email || '')}" placeholder="you@yourcompany.ca" />
                <span class="field-hint">Tip: Use an email matching your company website for instant auto-approval.</span>
              </div>
              <div class="form-field">
                <label for="cl-phone">Direct Phone for Verification</label>
                <input type="tel" id="cl-phone" placeholder="(250) 555-0199" />
              </div>
              <div class="form-field full">
                <label for="cl-note">Role / Verification Note</label>
                <input type="text" id="cl-note" placeholder="e.g. Owner — Kelowna Chamber member since 2021" />
              </div>
            </div>
            <div style="margin-top:1.25rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;">
              <a href="/businesses/${esc(business.slug)}" class="btn btn-ghost" data-nav="/businesses/${esc(business.slug)}">Cancel</a>
              <button type="submit" class="btn btn-primary">Verify &amp; Claim Business</button>
            </div>
          </form>
          <div id="claim-result"></div>`
          }
        </div>
      </section>
    `;

    const form = document.getElementById('claim-form');
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          const payload = {
            full_name: document.getElementById('cl-name')?.value.trim(),
            password: document.getElementById('cl-pass')?.value,
            business_email: document.getElementById('cl-email').value.trim(),
            contact_phone: document.getElementById('cl-phone').value.trim(),
            verification_note: document.getElementById('cl-note').value.trim(),
          };
          const resp = await fetch(`/api/claim/${encodeURIComponent(slug)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.error || 'Could not submit claim');
          await ctx.refreshBootstrap();
          document.getElementById('claim-result').innerHTML = `
            <div class="alert-box ${data.autoVerified ? 'alert-success' : 'alert-warn'}" style="margin-top:1rem;">
              <strong>${data.autoVerified ? 'Verified & Claimed!' : 'Claim Submitted for Verification'}</strong><br />
              ${esc(data.message)}
              <div style="margin-top:0.75rem;">
                <a href="/portal" class="btn btn-primary btn-sm" data-nav="/portal">Open Partner Portal</a>
              </div>
            </div>`;
          form.style.display = 'none';
        } catch (err) {
          ctx.toast(err.message, 'error');
        }
      };
    }
  }

  // ---- 3. Partner Portal (/portal) ----
  async function renderPartnerPortal(root, ctx) {
    if (!ctx.user) {
      ctx.navigate('/login?next=/portal');
      return;
    }
    const res = await fetch('/api/partner/my-listings');
    const data = await res.json();
    const listings = data.listings || [];
    const inquiries = data.inquiries || [];
    const claims = data.claims || [];
    let editingId = listings[0]?.id || null;

    function draw() {
      const activeBiz = listings.find((b) => b.id === editingId) || null;
      const catOptions = (ctx.bootstrap.allCategories || [])
        .map((c) => `<option value="${esc(c.name)}"></option>`)
        .join('');

      root.innerHTML = `
        <section class="page-banner">
          <div class="container" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
            <div>
              <h1>Partner Portal</h1>
              <p>Welcome back, ${esc(ctx.user.full_name)}. Edit your Kelowna listings live, upload auto-resized images, and review incoming customer inquiries.</p>
            </div>
            <div style="display:flex;gap:0.5rem;">
              ${ctx.user.role === 'admin' ? `<a href="/admin/import" class="btn btn-gold btn-sm" data-nav="/admin/import">Chamber Bulk Importer</a><a href="/admin" class="btn btn-outline-light btn-sm" data-nav="/admin">Admin Console</a>` : ''}
              <a href="/become-a-partner" class="btn btn-outline-light btn-sm" data-nav="/become-a-partner">+ Add New Business</a>
              <button type="button" class="btn btn-outline-light btn-sm" id="portal-logout">Sign Out</button>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            ${claims.length ? `
              <div class="alert-box alert-info" style="margin-bottom:1.25rem;">
                <strong>Your Claim Requests:</strong>
                ${claims.map((c) => `${esc(c.business_name)} (${esc(c.status.toUpperCase())})`).join(' · ')}
              </div>` : ''}

            ${
              listings.length === 0
                ? `<div class="empty-state">
                    <h3>No listings linked to your account yet</h3>
                    <p class="muted">Create a new business listing or claim an existing Kelowna Chamber listing from the directory.</p>
                    <a href="/become-a-partner" class="btn btn-primary" data-nav="/become-a-partner">Create Your First Listing</a>
                  </div>`
                : `
              <div style="display:grid;grid-template-columns:280px 1fr;gap:1.5rem;align-items:start;" class="portal-layout">
                <div class="card" style="padding:1rem;">
                  <h3 style="margin-bottom:0.75rem;">Your Listings (${listings.length})</h3>
                  <div style="display:grid;gap:0.5rem;">
                    ${listings
                      .map(
                        (b) => `
                      <button type="button" class="btn ${b.id === editingId ? 'btn-primary' : 'btn-ghost'} btn-sm" style="justify-content:flex-start;text-align:left;white-space:normal;" data-edit-id="${b.id}">
                        ${esc(b.name)}
                      </button>`
                      )
                      .join('')}
                  </div>
                </div>

                <div>
                  ${activeBiz ? `
                    <form class="card" id="portal-edit-form">
                      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
                        <div>
                          <h3>Editing: ${esc(activeBiz.name)}</h3>
                          <p class="muted-sm">Changes save live immediately. Tier: <strong>${esc(activeBiz.tier.toUpperCase())}</strong></p>
                        </div>
                        <a href="/businesses/${esc(activeBiz.slug)}" class="btn btn-ghost btn-sm" data-nav="/businesses/${esc(activeBiz.slug)}">View Live Profile →</a>
                      </div>

                      <div class="form-grid">
                        <div class="form-field">
                          <label>Business Name</label>
                          <input type="text" id="pe-name" value="${esc(activeBiz.name)}" required />
                        </div>
                        <div class="form-field">
                          <label>Category (Pick or Type New)</label>
                          <input type="text" id="pe-cat" list="pe-cat-list" value="${esc(activeBiz.category_name)}" required />
                          <datalist id="pe-cat-list">${catOptions}</datalist>
                        </div>
                        <div class="form-field">
                          <label>Address</label>
                          <input type="text" id="pe-addr" value="${esc(activeBiz.address)}" />
                        </div>
                        <div class="form-field">
                          <label>Phone</label>
                          <input type="tel" id="pe-phone" value="${esc(activeBiz.phone)}" />
                        </div>
                        <div class="form-field">
                          <label>Website</label>
                          <input type="url" id="pe-web" value="${esc(activeBiz.website)}" />
                        </div>
                        <div class="form-field">
                          <label>Plan Tier</label>
                          <select id="pe-tier">
                            ${['chamber', 'free', 'basic', 'standard', 'premium'].map((t) => `<option value="${t}" ${activeBiz.tier === t ? 'selected' : ''}>${t.toUpperCase()}</option>`).join('')}
                          </select>
                        </div>
                        <div class="form-field full">
                          <label>Tagline</label>
                          <input type="text" id="pe-tagline" value="${esc(activeBiz.tagline)}" />
                        </div>
                        <div class="form-field full">
                          <label>About / Description</label>
                          <textarea id="pe-desc">${esc(activeBiz.description)}</textarea>
                        </div>

                        <div class="form-field">
                          <label>Logo (Auto-Resized 400×400 WebP)</label>
                          <div class="upload-zone">
                            <input type="file" id="pe-logo-file" accept="image/*" />
                            ${activeBiz.logo_url ? `<div class="upload-preview-row"><img src="${esc(activeBiz.logo_url)}" class="upload-preview-logo" alt="Logo" /><span class="muted-sm">Auto-resized square WebP</span></div>` : ''}
                          </div>
                        </div>

                        <div class="form-field">
                          <label>16:9 Cover Banner (Interactive Crop → 1600×900)</label>
                          <div class="upload-zone">
                            <input type="file" id="pe-cover-file" accept="image/*" />
                            ${activeBiz.cover_url ? `<div class="upload-preview-row"><img src="${esc(activeBiz.cover_thumb_url || activeBiz.cover_url)}" class="upload-preview-cover" alt="Cover" /><span class="muted-sm">Auto-resized 16:9 WebP</span></div>` : ''}
                          </div>
                        </div>

                        <div class="form-field">
                          <label>Special Offer Headline</label>
                          <input type="text" id="pe-promo-title" value="${esc(activeBiz.promo_offer?.title || '')}" placeholder="Optional current offer" />
                        </div>
                        <div class="form-field">
                          <label>Special Offer Details</label>
                          <input type="text" id="pe-promo-details" value="${esc(activeBiz.promo_offer?.details || '')}" placeholder="Terms or how to redeem" />
                        </div>
                      </div>

                      <div style="margin-top:1.25rem;display:flex;justify-content:flex-end;">
                        <button type="submit" class="btn btn-primary">Save Live Changes</button>
                      </div>
                    </form>` : ''}

                  <div class="card" style="margin-top:1.25rem;">
                    <h3 style="margin-bottom:0.75rem;">Customer Quote Inquiries (${inquiries.length})</h3>
                    ${
                      inquiries.length === 0
                        ? '<p class="muted-sm">No customer messages yet. Inquiries sent from your live listing profile appear here automatically.</p>'
                        : `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Business</th><th>From</th><th>Message</th><th>Date</th></tr></thead><tbody>
                            ${inquiries
                              .map(
                                (q) => `<tr>
                                <td><strong>${esc(q.business_name)}</strong></td>
                                <td>${esc(q.sender_name)}<br /><span class="muted-sm">${esc(q.sender_email)} ${esc(q.sender_phone)}</span></td>
                                <td>${esc(q.message)}</td>
                                <td><span class="muted-sm">${esc(q.created_at)}</span></td>
                              </tr>`
                              )
                              .join('')}
                          </tbody></table></div>`
                    }
                  </div>
                </div>
              </div>`
            }
          </div>
        </section>
      `;

      document.getElementById('portal-logout').onclick = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        await ctx.refreshBootstrap();
        ctx.navigate('/');
      };

      root.querySelectorAll('[data-edit-id]').forEach((btn) => {
        btn.onclick = () => {
          editingId = Number(btn.getAttribute('data-edit-id'));
          draw();
        };
      });

      const logoFile = document.getElementById('pe-logo-file');
      if (logoFile && activeBiz) {
        logoFile.onchange = async () => {
          const f = logoFile.files[0];
          if (!f) return;
          try {
            const img = await window.OkanaganMedia.uploadImage(f, 'logo');
            if (img) {
              activeBiz.logo_url = img.url;
              activeBiz.logo_meta = img;
              ctx.toast(img.summary, 'success');
              draw();
            }
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }

      const coverFile = document.getElementById('pe-cover-file');
      if (coverFile && activeBiz) {
        coverFile.onchange = async () => {
          const f = coverFile.files[0];
          if (!f) return;
          try {
            const img = await window.OkanaganMedia.uploadImage(f, 'cover', { interactive: true });
            if (img) {
              activeBiz.cover_url = img.url;
              activeBiz.cover_thumb_url = img.thumbUrl;
              activeBiz.cover_meta = img;
              ctx.toast(img.summary, 'success');
              draw();
            }
          } catch (err) {
            ctx.toast(err.message, 'error');
          } finally {
            coverFile.value = '';
          }
        };
      }

      const form = document.getElementById('portal-edit-form');
      if (form && activeBiz) {
        form.onsubmit = async (e) => {
          e.preventDefault();
          try {
            const resp = await fetch(`/api/partner/listings/${activeBiz.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: document.getElementById('pe-name').value.trim(),
                category: document.getElementById('pe-cat').value.trim(),
                address: document.getElementById('pe-addr').value.trim(),
                phone: document.getElementById('pe-phone').value.trim(),
                website: document.getElementById('pe-web').value.trim(),
                tier: document.getElementById('pe-tier').value,
                tagline: document.getElementById('pe-tagline').value.trim(),
                description: document.getElementById('pe-desc').value.trim(),
                logo_url: activeBiz.logo_url,
                logo_meta: activeBiz.logo_meta,
                cover_url: activeBiz.cover_url,
                cover_thumb_url: activeBiz.cover_thumb_url,
                cover_meta: activeBiz.cover_meta,
                promo_offer: {
                  title: document.getElementById('pe-promo-title').value.trim(),
                  details: document.getElementById('pe-promo-details').value.trim(),
                },
              }),
            });
            const out = await resp.json();
            if (!resp.ok) throw new Error(out.error || 'Update failed');
            Object.assign(activeBiz, out.business);
            await ctx.refreshBootstrap();
            ctx.toast('Listing updated live!', 'success');
            draw();
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }
    }

    draw();
  }

  // ---- 4. Kelowna Chamber of Commerce Bulk Importer (/admin/import) & Admin Console (/admin) ----
  async function renderAdminArea(root, mode, ctx) {
    if (!ctx.user || ctx.user.role !== 'admin') {
      root.innerHTML = `
        <section class="page-banner">
          <div class="container">
            <h1>Kelowna Chamber Importer &amp; Admin Console</h1>
            <p>Sign in with your Okanagan Connect administrator account to add Chamber of Commerce members (logo, name, address, individual category) and approve ownership claims.</p>
          </div>
        </section>
        <section class="section">
          <div class="container" style="max-width:480px;">
            <form class="card" id="admin-quick-login">
              <h3 style="margin-bottom:0.5rem;">Admin Sign In</h3>
              <div class="alert-box alert-info" style="font-size:0.84rem;">
                Demo Admin Credentials:<br />
                Email: <strong>admin@okanaganconnect.ca</strong><br />
                Password: <strong>Okanagan2026!</strong>
              </div>
              <div class="form-field" style="margin-bottom:0.85rem;">
                <label>Admin Email</label>
                <input type="email" id="adm-email" value="admin@okanaganconnect.ca" required />
              </div>
              <div class="form-field" style="margin-bottom:1.1rem;">
                <label>Password</label>
                <input type="password" id="adm-pass" value="Okanagan2026!" required />
              </div>
              <div id="adm-login-error" style="display:none;" class="alert-box alert-warn"></div>
              <button type="submit" class="btn btn-primary" style="width:100%;">Sign In as Admin</button>
            </form>
          </div>
        </section>
      `;
      document.getElementById('admin-quick-login').onsubmit = async (e) => {
        e.preventDefault();
        const errBox = document.getElementById('adm-login-error');
        errBox.style.display = 'none';
        const r = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: document.getElementById('adm-email').value.trim(),
            password: document.getElementById('adm-pass').value,
          }),
        });
        const d = await r.json();
        if (!r.ok) {
          errBox.textContent = d.error || 'Invalid email or password.';
          errBox.style.display = 'block';
          ctx.toast(d.error || 'Login failed', 'error');
          return;
        }
        await ctx.refreshBootstrap();
        ctx.toast(`Signed in as ${d.user.full_name}`, 'success');
        ctx.navigate(mode === 'import' ? '/admin/import' : '/admin');
      };
      return;
    }

    const res = await fetch('/api/admin/overview');
    const overview = await res.json();
    let activeTab = mode === 'import' ? 'chamber-single' : 'listings';

    function draw() {
      const catOptions = overview.categories.map((c) => `<option value="${esc(c.name)}"></option>`).join('');
      const pendingClaims = overview.claims.filter((c) => c.status === 'pending').length;

      root.innerHTML = `
        <section class="page-banner">
          <div class="container" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
            <div>
              <h1>Kelowna Chamber Importer &amp; Directory Admin</h1>
              <p>Add Kelowna Chamber of Commerce members with logo, name, address, and their own category—every uploaded logo is automatically trimmed &amp; resized to 400×400 WebP.</p>
              <div style="margin-top:0.55rem;display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;">
                <span class="badge ${overview.storageMode === 'supabase' ? 'badge-success' : 'badge-gold'}">
                  ${overview.storageMode === 'supabase'
                    ? 'Database: Supabase Postgres + Storage (Permanent)'
                    : overview.storageMode === 'supabase-needs-schema'
                      ? 'Database: Supabase Connected — Run schema.sql to Activate'
                      : 'Database: Temporary SQLite (Connect Supabase to Persist)'}
                </span>
              </div>
            </div>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-gold btn-sm" id="admin-test-email">
                ${overview.resendConfigured ? 'Send Test Email (Resend)' : 'Test Resend Email'}
              </button>
              <a href="/businesses" class="btn btn-outline-light btn-sm" data-nav="/businesses">View Live Directory</a>
              <a href="/portal" class="btn btn-outline-light btn-sm" data-nav="/portal">Partner Portal</a>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="tabs-bar">
              <button type="button" class="tab-btn ${activeTab === 'chamber-single' ? 'active' : ''}" data-tab="chamber-single">Quick Add Chamber Member</button>
              <button type="button" class="tab-btn ${activeTab === 'chamber-csv' ? 'active' : ''}" data-tab="chamber-csv">Bulk CSV Import</button>
              <button type="button" class="tab-btn ${activeTab === 'chamber-logos' ? 'active' : ''}" data-tab="chamber-logos">Batch Auto-Resize Logos</button>
              <button type="button" class="tab-btn ${activeTab === 'listings' ? 'active' : ''}" data-tab="listings">All Listings (${overview.businesses.length})</button>
              <button type="button" class="tab-btn ${activeTab === 'claims' ? 'active' : ''}" data-tab="claims">Claim Requests ${pendingClaims ? `(${pendingClaims} pending)` : ''}</button>
            </div>

            ${activeTab === 'chamber-single' ? `
              <form class="card" id="chamber-single-form">
                <h3 style="margin-bottom:0.3rem;">Add Kelowna Chamber Member (Logo + Name + Address + Category)</h3>
                <p class="muted-sm" style="margin-bottom:1.2rem;">Creates a live, claimable Chamber listing immediately. Type any new category name and it is added to the directory automatically.</p>
                <div class="form-grid">
                  <div class="form-field">
                    <label for="cs-name">Business Name *</label>
                    <input type="text" id="cs-name" required placeholder="e.g. Okanagan Valley Floral Studio" />
                  </div>
                  <div class="form-field">
                    <label for="cs-cat">Category (Existing or Brand New) *</label>
                    <input type="text" id="cs-cat" list="cs-cat-list" required placeholder="e.g. Florists & Event Design" />
                    <datalist id="cs-cat-list">${catOptions}</datalist>
                  </div>
                  <div class="form-field">
                    <label for="cs-addr">Street Address *</label>
                    <input type="text" id="cs-addr" required placeholder="e.g. 1420 Pandosy St, Kelowna, BC V1Y 1P3" />
                  </div>
                  <div class="form-field">
                    <label for="cs-comm">Community</label>
                    <select id="cs-comm">
                      ${(ctx.bootstrap.communities || []).map((c) => `<option value="${esc(c.name)}" ${c.name === 'Kelowna' ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-field">
                    <label for="cs-phone">Phone (Optional)</label>
                    <input type="tel" id="cs-phone" placeholder="(250) 555-0100" />
                  </div>
                  <div class="form-field">
                    <label for="cs-web">Website (Optional — enables auto-verified claims)</label>
                    <input type="url" id="cs-web" placeholder="https://memberbusiness.ca" />
                  </div>
                  <div class="form-field full">
                    <label for="cs-logo">Member Logo (Automatically trimmed &amp; resized to 400×400 WebP)</label>
                    <div class="upload-zone">
                      <input type="file" id="cs-logo" accept="image/*" />
                      <p class="field-hint" style="margin-top:0.45rem;">Upload any PNG, JPG, or WebP logo—our Sharp pipeline automatically trims whitespace, pads it cleanly to 400×400 square, and converts to fast WebP.</p>
                    </div>
                  </div>
                </div>
                <div style="margin-top:1.25rem;display:flex;justify-content:flex-end;">
                  <button type="submit" class="btn btn-primary">Add Chamber Member &amp; Auto-Resize Logo</button>
                </div>
                <div id="cs-result" style="margin-top:1rem;"></div>
              </form>
            ` : ''}

            ${activeTab === 'chamber-csv' ? `
              <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
                  <div>
                    <h3>Bulk CSV Import — Kelowna Chamber of Commerce Members</h3>
                    <p class="muted-sm">Import dozens or hundreds of Chamber members at once. Every business is automatically assigned to its own category (creating new categories on the fly).</p>
                  </div>
                  <a href="/api/admin/chamber/template.csv" class="btn btn-ghost btn-sm" download>Download CSV Template</a>
                </div>
                <form id="chamber-csv-form">
                  <div class="form-field" style="margin-bottom:1rem;">
                    <label for="csv-file">Upload CSV File</label>
                    <input type="file" id="csv-file" accept=".csv,text/csv" />
                  </div>
                  <div class="form-field" style="margin-bottom:1rem;">
                    <label for="csv-text">Or Paste Rows Directly (Header: name,address,category,community,phone,website)</label>
                    <textarea id="csv-text" rows="6" placeholder='name,address,category,community,phone,website&#10;"Okanagan Solar & Electric","1955 Kirschner Rd, Kelowna, BC","Electrical & Solar","Kelowna","(250) 555-0211","https://oksolar.ca"'></textarea>
                  </div>
                  <button type="submit" class="btn btn-primary">Import Chamber Members</button>
                </form>
                <div id="csv-result" style="margin-top:1rem;"></div>
              </div>
            ` : ''}

            ${activeTab === 'chamber-logos' ? `
              <div class="card">
                <h3 style="margin-bottom:0.3rem;">Batch Logo Uploader with Automatic Resizing</h3>
                <p class="muted-sm" style="margin-bottom:1.1rem;">Select up to 50 member logo files at once. Each logo is automatically trimmed &amp; resized to 400×400 WebP and matched to its Chamber listing by filename (e.g. <code>pandosy-village-dental-clinic.png</code>), or assign directly to one listing below.</p>
                <form id="batch-logo-form">
                  <div class="form-grid">
                    <div class="form-field">
                      <label for="bl-target">Target Business (Optional — leave Auto-Match for multiple logos)</label>
                      <select id="bl-target">
                        <option value="">Auto-Match by Filename (Recommended for Batch)</option>
                        ${overview.businesses.map((b) => `<option value="${b.id}">${esc(b.name)} (${esc(b.category_name)})</option>`).join('')}
                      </select>
                    </div>
                    <div class="form-field">
                      <label for="bl-files">Select Logo File(s)</label>
                      <input type="file" id="bl-files" accept="image/*" multiple required />
                    </div>
                  </div>
                  <div style="margin-top:1rem;">
                    <button type="submit" class="btn btn-primary">Auto-Resize &amp; Attach Logos</button>
                  </div>
                </form>
                <div id="bl-result" style="margin-top:1rem;"></div>
              </div>
            ` : ''}

            ${activeTab === 'listings' ? `
              <div class="card">
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Business</th>
                        <th>Category</th>
                        <th>Address</th>
                        <th>Status / Tier</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${overview.businesses
                        .map(
                          (b) => `<tr>
                          <td>
                            <div style="display:flex;align-items:center;gap:0.65rem;">
                              <div class="biz-logo-box" style="width:42px;height:42px;padding:3px;">
                                ${b.logo_url ? `<img src="${esc(b.logo_url)}" alt="" />` : `<div class="biz-logo-initials" style="font-size:0.85rem;">${esc(b.name.slice(0,2))}</div>`}
                              </div>
                              <div>
                                <a href="/businesses/${esc(b.slug)}" data-nav="/businesses/${esc(b.slug)}"><strong>${esc(b.name)}</strong></a>
                                ${b.is_chamber_member ? '<br /><span class="badge badge-chamber" style="font-size:0.68rem;">Chamber</span>' : ''}
                              </div>
                            </div>
                          </td>
                          <td>${esc(b.category_name)}</td>
                          <td><span class="muted-sm">${esc(b.address || b.community)}</span></td>
                          <td>
                            <span class="badge badge-muted">${esc(b.tier.toUpperCase())}</span>
                            ${b.is_claimed ? '<span class="badge badge-chamber">Claimed</span>' : '<span class="badge badge-claim">Unclaimed</span>'}
                          </td>
                          <td style="white-space:nowrap;">
                            <button type="button" class="btn btn-ghost btn-sm" data-toggle-featured="${b.id}" data-cur="${b.is_featured ? 1 : 0}">
                              ${b.is_featured ? 'Unfeature' : 'Feature'}
                            </button>
                            <button type="button" class="btn btn-danger btn-sm" data-del-biz="${b.id}">Delete</button>
                          </td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}

            ${activeTab === 'claims' ? `
              <div class="card">
                <h3 style="margin-bottom:0.85rem;">Ownership Claim Requests</h3>
                ${
                  overview.claims.length === 0
                    ? '<p class="muted-sm">No claim requests yet.</p>'
                    : `<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Business</th><th>Claimant</th><th>Verification Note</th><th>Status</th><th>Action</th></tr></thead><tbody>
                        ${overview.claims
                          .map(
                            (c) => `<tr>
                            <td><strong>${esc(c.business_name)}</strong></td>
                            <td>${esc(c.claimant_name)}<br /><span class="muted-sm">${esc(c.business_email)}</span></td>
                            <td>${esc(c.verification_note || '—')} ${c.auto_verified ? '<span class="badge badge-chamber">Domain Matched</span>' : ''}</td>
                            <td><span class="badge ${c.status === 'approved' ? 'badge-chamber' : c.status === 'rejected' ? 'badge-muted' : 'badge-claim'}">${esc(c.status.toUpperCase())}</span></td>
                            <td style="white-space:nowrap;">
                              ${c.status === 'pending' ? `<button type="button" class="btn btn-primary btn-sm" data-claim-decide="${c.id}" data-dec="approved">Approve</button> <button type="button" class="btn btn-danger btn-sm" data-claim-decide="${c.id}" data-dec="rejected">Reject</button>` : '—'}
                            </td>
                          </tr>`
                          )
                          .join('')}
                      </tbody></table></div>`
                }
              </div>
            ` : ''}
          </div>
        </section>
      `;

      root.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.onclick = () => {
          activeTab = btn.getAttribute('data-tab');
          draw();
        };
      });

      const testEmailBtn = document.getElementById('admin-test-email');
      if (testEmailBtn) {
        testEmailBtn.onclick = async () => {
          testEmailBtn.disabled = true;
          try {
            const r = await fetch('/api/admin/test-email', { method: 'POST' });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'Could not send test email');
            ctx.toast(d.message, 'success');
          } catch (err) {
            ctx.toast(err.message, 'error');
          } finally {
            testEmailBtn.disabled = false;
          }
        };
      }

      // Quick Add Single Chamber Member
      const csForm = document.getElementById('chamber-single-form');
      if (csForm) {
        csForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            const fd = new FormData();
            fd.append('name', document.getElementById('cs-name').value.trim());
            fd.append('category', document.getElementById('cs-cat').value.trim());
            fd.append('address', document.getElementById('cs-addr').value.trim());
            fd.append('community', document.getElementById('cs-comm').value);
            fd.append('phone', document.getElementById('cs-phone').value.trim());
            fd.append('website', document.getElementById('cs-web').value.trim());
            const logoF = document.getElementById('cs-logo').files[0];
            if (logoF) fd.append('logo', logoF);

            const r = await fetch('/api/admin/chamber/single', { method: 'POST', body: fd });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'Could not add member');

            overview.businesses.unshift(d.business);
            await ctx.refreshBootstrap();
            ctx.toast(`Added ${d.business.name} in ${d.business.category_name}!`, 'success');
            document.getElementById('cs-result').innerHTML = `
              <div class="alert-box alert-success">
                <strong>Added live to Kelowna Directory!</strong> ${esc(d.business.name)} → Category: <strong>${esc(d.business.category_name)}</strong>.
                ${d.logoResult ? `<br />${esc(d.logoResult.summary)}` : ''}
                <div style="margin-top:0.5rem;"><a href="/businesses/${esc(d.business.slug)}" class="btn btn-primary btn-sm" data-nav="/businesses/${esc(d.business.slug)}">View Listing →</a></div>
              </div>`;
            csForm.reset();
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }

      // Bulk CSV Import
      const csvForm = document.getElementById('chamber-csv-form');
      if (csvForm) {
        csvForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            const fd = new FormData();
            const f = document.getElementById('csv-file').files[0];
            if (f) fd.append('csv', f);
            else fd.append('csvText', document.getElementById('csv-text').value);

            const r = await fetch('/api/admin/chamber/csv', { method: 'POST', body: fd });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'CSV import failed');

            await ctx.refreshBootstrap();
            const ref = await fetch('/api/admin/overview');
            Object.assign(overview, await ref.json());
            ctx.toast(`Imported ${d.importedCount} Chamber members!`, 'success');
            document.getElementById('csv-result').innerHTML = `
              <div class="alert-box alert-success">
                <strong>Imported ${d.importedCount} Kelowna Chamber members!</strong>
                ${d.newCategories.length ? `<br />New categories auto-created: <strong>${d.newCategories.map(esc).join(', ')}</strong>` : ''}
                <div style="margin-top:0.6rem;"><a href="/businesses?chamber=1" class="btn btn-primary btn-sm" data-nav="/businesses?chamber=1">View Chamber Members in Directory →</a></div>
              </div>`;
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }

      // Batch Logo Auto-Resizer
      const blForm = document.getElementById('batch-logo-form');
      if (blForm) {
        blForm.onsubmit = async (e) => {
          e.preventDefault();
          try {
            const fd = new FormData();
            const targetId = document.getElementById('bl-target').value;
            if (targetId) fd.append('businessId', targetId);
            const files = document.getElementById('bl-files').files;
            for (const f of files) fd.append('logos', f);

            const r = await fetch('/api/admin/chamber/batch-logos', { method: 'POST', body: fd });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error || 'Batch logo upload failed');

            await ctx.refreshBootstrap();
            const ref = await fetch('/api/admin/overview');
            Object.assign(overview, await ref.json());

            document.getElementById('bl-result').innerHTML = d.results
              .map((item) =>
                item.ok
                  ? `<div class="upload-preview-row">
                      <img src="${esc(item.image.url)}" class="upload-preview-logo" alt="" />
                      <div>
                        <strong>${esc(item.fileName)}</strong> → ${item.matchedBusiness ? `Matched to <strong>${esc(item.matchedBusiness.name)}</strong>` : '<span class="muted-sm">Resized (no matching filename found; select a target business above to assign)</span>'}
                        <div class="resize-telemetry">${esc(item.image.summary)}</div>
                      </div>
                    </div>`
                  : `<div class="alert-box alert-warn">${esc(item.fileName)}: ${esc(item.error)}</div>`
              )
              .join('');
            ctx.toast(`Processed ${d.results.length} logo(s)!`, 'success');
          } catch (err) {
            ctx.toast(err.message, 'error');
          }
        };
      }

      // Listing actions & claim decisions
      root.querySelectorAll('[data-toggle-featured]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute('data-toggle-featured');
          const cur = btn.getAttribute('data-cur') === '1';
          await fetch(`/api/admin/businesses/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ is_featured: !cur }),
          });
          const ref = await fetch('/api/admin/overview');
          Object.assign(overview, await ref.json());
          await ctx.refreshBootstrap();
          ctx.toast(!cur ? 'Marked as Featured!' : 'Removed from Featured', 'success');
          draw();
        };
      });

      root.querySelectorAll('[data-del-biz]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute('data-del-biz');
          await fetch(`/api/admin/businesses/${id}`, { method: 'DELETE' });
          const ref = await fetch('/api/admin/overview');
          Object.assign(overview, await ref.json());
          await ctx.refreshBootstrap();
          ctx.toast('Listing removed.', 'info');
          draw();
        };
      });

      root.querySelectorAll('[data-claim-decide]').forEach((btn) => {
        btn.onclick = async () => {
          const id = btn.getAttribute('data-claim-decide');
          const decision = btn.getAttribute('data-dec');
          await fetch(`/api/admin/claims/${id}/decision`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ decision }),
          });
          const ref = await fetch('/api/admin/overview');
          Object.assign(overview, await ref.json());
          ctx.toast(`Claim ${decision}.`, 'success');
          draw();
        };
      });
    }

    draw();
  }

  return {
    renderBecomePartner,
    renderClaimPage,
    renderPartnerPortal,
    renderAdminArea,
  };
})();
