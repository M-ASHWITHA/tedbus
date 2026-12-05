// The two outside delivery channels: email (Brevo) and push (Web Push).
// Each function either: returns { ok: true }, returns { skipped: true, reason } (not set up / nothing to do),
// or THROWS an error (a real failure that should be retried).

const Customer = require('../models/customer');

/* ---------------- EMAIL (Brevo) ---------------- */

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function emailHtml(title, message) {
  const site = process.env.FRONTEND_URL || '';
  return `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;border:1px solid #eee;border-radius:10px;overflow:hidden">
    <div style="background:#d84e55;color:#fff;padding:14px 18px;font-size:18px;font-weight:bold">TedBus</div>
    <div style="padding:18px">
      <h2 style="margin:0 0 10px;color:#222;font-size:18px">${escapeHtml(title)}</h2>
      <p style="color:#444;line-height:1.5;margin:0">${escapeHtml(message)}</p>
    </div>
    <div style="padding:12px 18px;background:#fafafa;color:#888;font-size:12px">
      ${site ? `<a href="${escapeHtml(site)}/notifications" style="color:#888">Manage your notification preferences</a>` : 'You can change your notification preferences in the TedBus app.'}
    </div>
  </div>`;
}

async function sendEmail({ to, title, message }) {
  if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM) {
    return { skipped: true, reason: 'Email is not set up on the server (BREVO_API_KEY / MAIL_FROM missing)' };
  }
  if (!to) return { skipped: true, reason: 'This user has no email address' };

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'TedBus', email: process.env.MAIL_FROM },
      to: [{ email: to }],
      subject: title,
      htmlContent: emailHtml(title, message),
      textContent: message,
    }),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`Email service answered ${response.status} ${body.slice(0, 120)}`);
  }
  return { ok: true };
}

/* ---------------- PUSH (Web Push) ---------------- */

let webpush; // undefined = not tried yet, false = not available

function getWebPush() {
  if (webpush !== undefined) return webpush;
  try {
    const wp = require('web-push');
    if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
      webpush = false;
    } else {
      wp.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
      webpush = wp;
    }
  } catch (e) {
    webpush = false;
  }
  return webpush;
}

async function sendPush(user, { title, body, url }) {
  const wp = getWebPush();
  if (!wp) return { skipped: true, reason: 'Push is not set up on the server (web-push / VAPID keys missing)' };

  const subscriptions = user.pushSubscriptions || [];
  if (subscriptions.length === 0) return { skipped: true, reason: 'No device has turned on push notifications' };

  let delivered = 0;
  let lastError = null;
  const expired = [];
  for (const sub of subscriptions) {
    try {
      await wp.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } },
        JSON.stringify({ title, body, url: url || '/notifications' })
      );
      delivered++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) expired.push(sub.endpoint); // device removed the permission
      else lastError = e;
    }
  }
  if (expired.length) {
    await Customer.updateOne({ _id: user._id }, { $pull: { pushSubscriptions: { endpoint: { $in: expired } } } });
  }
  if (delivered === 0 && lastError) throw new Error(`Push service error: ${lastError.message || lastError.statusCode}`);
  if (delivered === 0) return { skipped: true, reason: 'The saved device permissions had expired' };
  return { ok: true };
}

module.exports = { sendEmail, sendPush, emailHtml };
