/* Transactional email sender for Okanagan Connect via Resend REST API */

const SITE_URL = process.env.SITE_URL || 'https://okanaganconnect.ca';
const SUPPORT_EMAIL = process.env.ADMIN_NOTIFY_EMAIL || 'support@okanaganconnect.ca';
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || `Okanagan Connect <${SUPPORT_EMAIL}>`;

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isResendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim());
}

function wrapEmailHtml(title, bodyHtml) {
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f9f7f3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#172533;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border:1px solid #e4ddd2;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="background:#15293d;padding:22px 28px;color:#ffffff;">
              <div style="font-size:20px;font-weight:700;letter-spacing:-0.01em;">Okanagan Connect</div>
              <div style="font-size:12px;color:#93c5e0;text-transform:uppercase;letter-spacing:0.08em;margin-top:2px;">okanaganconnect.ca · Kelowna &amp; Okanagan Valley</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h2 style="margin:0 0 14px;font-size:20px;color:#15293d;">${esc(title)}</h2>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f4f1ea;padding:16px 28px;font-size:12px;color:#62707d;border-top:1px solid #e4ddd2;">
              Okanagan Connect · Kelowna, BC · <a href="mailto:${esc(SUPPORT_EMAIL)}" style="color:#206998;text-decoration:none;">${esc(SUPPORT_EMAIL)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendEmail({ to, subject, html, replyTo, bcc }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured' };
  }

  const recipients = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!recipients.length) {
    return { sent: false, reason: 'No recipient email' };
  }

  const payload = {
    from: FROM_EMAIL,
    to: recipients,
    subject,
    html,
  };
  if (replyTo) payload.reply_to = replyTo;
  if (bcc) payload.bcc = Array.isArray(bcc) ? bcc : [bcc];

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error('Resend API error:', res.status, data);
      return { sent: false, error: data.message || `HTTP ${res.status}` };
    }
    return { sent: true, id: data.id };
  } catch (err) {
    console.error('Resend network error:', err.message);
    return { sent: false, error: err.message };
  }
}

async function sendInquiryEmail({ business, inquiry }) {
  const targetEmail = business.email || SUPPORT_EMAIL;
  const bcc = business.email && business.email.toLowerCase() !== SUPPORT_EMAIL.toLowerCase() ? SUPPORT_EMAIL : undefined;

  const html = wrapEmailHtml(
    `New Quote / Inquiry for ${business.name}`,
    `
    <p style="margin:0 0 12px;line-height:1.6;">You received a new customer message from your listing on <strong>Okanagan Connect</strong>:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="background:#f9f7f3;border:1px solid #e4ddd2;border-radius:10px;margin-bottom:16px;font-size:14px;">
      <tr><td style="width:120px;color:#62707d;"><strong>Name:</strong></td><td>${esc(inquiry.sender_name)}</td></tr>
      <tr><td style="color:#62707d;"><strong>Email:</strong></td><td><a href="mailto:${esc(inquiry.sender_email)}" style="color:#206998;">${esc(inquiry.sender_email)}</a></td></tr>
      ${inquiry.sender_phone ? `<tr><td style="color:#62707d;"><strong>Phone:</strong></td><td>${esc(inquiry.sender_phone)}</td></tr>` : ''}
    </table>
    <p style="margin:0 0 8px;font-weight:600;">Message:</p>
    <div style="background:#ffffff;border-left:3px solid #206998;padding:10px 14px;margin-bottom:18px;white-space:pre-wrap;line-height:1.6;">${esc(inquiry.message)}</div>
    <p style="margin:0;"><a href="${SITE_URL}/portal" style="display:inline-block;background:#15293d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Open Partner Portal</a></p>
    `
  );

  return sendEmail({
    to: targetEmail,
    bcc,
    replyTo: inquiry.sender_email,
    subject: `New Okanagan Connect Inquiry for ${business.name}`,
    html,
  });
}

async function sendWelcomeListingEmail({ business, user }) {
  const html = wrapEmailHtml(
    `${business.name} Is Now Live on Okanagan Connect`,
    `
    <p style="margin:0 0 12px;line-height:1.6;">Hi ${esc(user.full_name || 'Partner')},</p>
    <p style="margin:0 0 14px;line-height:1.6;">Your business listing <strong>${esc(business.name)}</strong> is now published in <strong>${esc(business.category_name)}</strong> (${esc(business.community)}, BC) on Okanagan Connect.</p>
    <p style="margin:0 0 18px;">
      <a href="${SITE_URL}/businesses/${esc(business.slug)}" style="display:inline-block;background:#15293d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;margin-right:8px;">View Live Listing</a>
      <a href="${SITE_URL}/portal" style="display:inline-block;background:#e3961d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Manage in Partner Portal</a>
    </p>
    <p style="margin:0;font-size:13px;color:#62707d;">Need help? Reply to this email or contact ${esc(SUPPORT_EMAIL)}.</p>
    `
  );

  return sendEmail({
    to: user.email,
    bcc: user.email.toLowerCase() !== SUPPORT_EMAIL.toLowerCase() ? SUPPORT_EMAIL : undefined,
    subject: `${business.name} is live on Okanagan Connect`,
    html,
  });
}

async function sendClaimNotificationEmail({ business, claimantEmail, claimantName, autoVerified, verificationNote }) {
  const ownerHtml = wrapEmailHtml(
    autoVerified ? `Verified! You Now Manage ${business.name}` : `Claim Request Received for ${business.name}`,
    autoVerified
      ? `<p style="margin:0 0 14px;line-height:1.6;">Hi ${esc(claimantName)}, your business email domain matched <strong>${esc(business.name)}</strong> and your ownership has been automatically verified.</p>
         <p style="margin:0;"><a href="${SITE_URL}/portal" style="display:inline-block;background:#15293d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Edit Your Profile in Partner Portal</a></p>`
      : `<p style="margin:0 0 14px;line-height:1.6;">Hi ${esc(claimantName)}, we received your ownership claim for <strong>${esc(business.name)}</strong>. Our Kelowna team will review it shortly and email you as soon as it's approved.</p>`
  );

  const adminHtml = wrapEmailHtml(
    `${autoVerified ? 'Auto-Verified Claim' : 'Action Needed: New Claim Request'} — ${business.name}`,
    `<p style="margin:0 0 12px;line-height:1.6;"><strong>Business:</strong> ${esc(business.name)}<br /><strong>Claimant:</strong> ${esc(claimantName)} (${esc(claimantEmail)})<br /><strong>Status:</strong> ${autoVerified ? 'Auto-Approved (Domain Match)' : 'Pending Admin Approval'}</p>
     ${verificationNote ? `<p style="margin:0 0 14px;"><strong>Note:</strong> ${esc(verificationNote)}</p>` : ''}
     <p style="margin:0;"><a href="${SITE_URL}/admin" style="display:inline-block;background:#15293d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Review in Admin Console</a></p>`
  );

  await Promise.all([
    sendEmail({
      to: claimantEmail,
      subject: autoVerified
        ? `Ownership Verified: ${business.name} on Okanagan Connect`
        : `Claim Request Received: ${business.name}`,
      html: ownerHtml,
    }),
    sendEmail({
      to: SUPPORT_EMAIL,
      replyTo: claimantEmail,
      subject: `[Okanagan Connect] ${autoVerified ? 'Verified' : 'Pending'} Claim: ${business.name}`,
      html: adminHtml,
    }),
  ]);
}

async function sendClaimDecisionEmail({ businessName, claimantEmail, decision }) {
  const approved = decision === 'approved';
  const html = wrapEmailHtml(
    approved ? `Your Claim for ${businessName} Was Approved` : `Update on Your Claim for ${businessName}`,
    approved
      ? `<p style="margin:0 0 14px;line-height:1.6;">Great news! Your ownership claim for <strong>${esc(businessName)}</strong> has been approved on Okanagan Connect.</p>
         <p style="margin:0;"><a href="${SITE_URL}/portal" style="display:inline-block;background:#15293d;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600;">Sign In to Partner Portal</a></p>`
      : `<p style="margin:0 0 14px;line-height:1.6;">We were unable to verify your claim for <strong>${esc(businessName)}</strong> at this time. Please reply to ${esc(SUPPORT_EMAIL)} with additional verification details and we will be happy to assist.</p>`
  );

  return sendEmail({
    to: claimantEmail,
    subject: approved
      ? `Approved: Manage ${businessName} on Okanagan Connect`
      : `Claim Update: ${businessName} on Okanagan Connect`,
    html,
  });
}

async function sendTestEmail(to = SUPPORT_EMAIL) {
  const html = wrapEmailHtml(
    'Resend Email Connected Successfully',
    `<p style="margin:0 0 12px;line-height:1.6;">This is a live test email from <strong>Okanagan Connect</strong> (<code>${esc(FROM_EMAIL)}</code>).</p>
     <p style="margin:0;color:#62707d;font-size:14px;">Customer inquiries, self-serve business signups, and Kelowna Chamber ownership claim alerts are now active.</p>`
  );
  return sendEmail({
    to,
    subject: 'Okanagan Connect — Resend Email Test',
    html,
  });
}

module.exports = {
  SUPPORT_EMAIL,
  FROM_EMAIL,
  isResendConfigured,
  sendEmail,
  sendInquiryEmail,
  sendWelcomeListingEmail,
  sendClaimNotificationEmail,
  sendClaimDecisionEmail,
  sendTestEmail,
};
