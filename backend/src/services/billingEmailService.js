import { env } from '../config/env.js';
import { brand } from '../config/brand.js';
import { formatInr } from '../constants/plans.js';
import { sendCrmMail } from './mailTransport.js';

function appBaseUrl() {
  return (env.frontendUrl || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
}

function money(amount) {
  return formatInr(Number(amount || 0).toFixed(2));
}

function invoiceLinesHtml(invoice) {
  return (invoice.lines || [])
    .map(
      (line) =>
        `<tr><td style="padding:8px 0;color:#334155">${line.label}</td><td style="padding:8px 0;text-align:right;color:#0f172a">${money(line.amount)}</td></tr>`
    )
    .join('');
}

export async function sendPlanThankYouEmail({ to, name, companyName, invoice }) {
  if (!to) return { sent: false };
  const settingsUrl = `${appBaseUrl()}/settings`;
  const subject = `Thank you for choosing ${brand.name}`;
  const text = [
    `Hi ${name || 'there'},`,
    '',
    `Thank you for choosing ${brand.name}.`,
    `Your payment for ${companyName || 'your workspace'} is confirmed.`,
    '',
    `Invoice: ${invoice.id}`,
    `Item: ${invoice.title || 'Plan'}`,
    `Amount paid: ${money(invoice.total)}`,
    '',
    'Your invoice is saved in Settings under Plan & billing.',
    `View invoices: ${settingsUrl}`,
    '',
    `Need help? Write to ${brand.supportEmail}.`,
    '',
    `— ${brand.name}`,
  ].join('\n');
  const html = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:32px;background:#ffffff;color:#160b24">
      <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:${brand.primary}">${brand.name}</p>
      <h1 style="margin:16px 0 8px;font-size:28px">Thank you for choosing ${brand.name}</h1>
      <p style="line-height:1.6;color:#475569">Hi ${name || 'there'}, your workspace <strong>${companyName || 'Pexbit CRM'}</strong> is active. This email is your payment receipt and invoice.</p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0">${invoiceLinesHtml(invoice)}
        <tr><td style="padding:10px 0;font-weight:700">Total paid</td><td style="padding:10px 0;text-align:right;font-weight:700">${money(invoice.total)}</td></tr>
      </table>
      <p style="color:#64748b;font-size:13px">Invoice ${invoice.id} · ${invoice.title || 'Plan'}</p>
      <p style="line-height:1.6;color:#475569">You can open the same invoice any time from Settings, under Plan &amp; billing.</p>
      <p><a href="${settingsUrl}" style="display:inline-block;padding:12px 20px;background:${brand.primary};color:#fff;text-decoration:none;border-radius:8px">View invoice in Settings</a></p>
      <p style="margin-top:24px;color:#64748b;font-size:13px">Questions? Write to ${brand.supportEmail}.</p>
    </div>
  `;
  await sendCrmMail({ to, subject, text, html });
  return { sent: true };
}

export async function sendPexAiThankYouEmail({ to, name, companyName, invoice }) {
  if (!to) return { sent: false };
  const dashboardUrl = `${appBaseUrl()}/dashboard`;
  const settingsUrl = `${appBaseUrl()}/settings`;
  const subject = 'Thank you for Choosing Pex AI';
  const text = [
    `Hi ${name || 'there'},`,
    '',
    'Thank you for Choosing Pex AI.',
    `Your payment is confirmed and Pex AI is now unlocked for ${companyName || 'your workspace'}.`,
    '',
    `Invoice: ${invoice.id}`,
    `Pex AI add-on: ${money(invoice.subtotal)}`,
    `GST (${invoice.gstPercent || 18}%): ${money(invoice.gst)}`,
    `Amount paid: ${money(invoice.total)}`,
    '',
    'What you can do next:',
    '- Ask about your customers in Hindi, English, and Hinglish',
    '- Review today’s priorities, message drafts, and call summaries',
    '- Confirm every action before Pex AI changes a record',
    '',
    `Open dashboard: ${dashboardUrl}`,
    `View invoice: ${settingsUrl}`,
    '',
    `Need help? Write to ${brand.supportEmail}.`,
    '',
    `— ${brand.name}`,
  ].join('\n');
  const html = `
    <div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:32px;background:#ffffff;color:#160b24">
      <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:${brand.primary}">Pex AI</p>
      <h1 style="margin:16px 0 8px;font-size:28px">Thank you for Choosing Pex AI</h1>
      <p style="line-height:1.6;color:#475569">Hi ${name || 'there'}, your payment is confirmed. Pex AI is now unlocked for <strong>${companyName || 'your workspace'}</strong>, and your team can use it from the dashboard.</p>
      <table style="width:100%;border-collapse:collapse;margin:20px 0">
        <tr><td style="padding:8px 0">Pex AI add-on</td><td style="padding:8px 0;text-align:right">${money(invoice.subtotal)}</td></tr>
        <tr><td style="padding:8px 0">GST (${invoice.gstPercent || 18}%)</td><td style="padding:8px 0;text-align:right">${money(invoice.gst)}</td></tr>
        <tr><td style="padding:10px 0;font-weight:700">Total paid</td><td style="padding:10px 0;text-align:right;font-weight:700">${money(invoice.total)}</td></tr>
      </table>
      <p style="color:#64748b;font-size:13px">Invoice ${invoice.id}</p>
      <p style="line-height:1.6;color:#475569">Pex AI can answer questions about your customers, prepare message drafts, and summarise calls. Every action still needs your confirmation before anything changes.</p>
      <p><a href="${dashboardUrl}" style="display:inline-block;padding:12px 20px;background:${brand.primary};color:#fff;text-decoration:none;border-radius:8px">Open dashboard</a></p>
      <p style="margin-top:12px"><a href="${settingsUrl}" style="color:${brand.primary}">View this invoice in Settings</a></p>
      <p style="margin-top:24px;color:#64748b;font-size:13px">Questions? Write to ${brand.supportEmail}.</p>
    </div>
  `;
  await sendCrmMail({ to, subject, text, html });
  return { sent: true };
}
