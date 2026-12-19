import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendCrmMail } from '../services/mailTransport.js';
import { brand } from '../config/brand.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_STORE_DIR = path.resolve(__dirname, '../../data');
const DEMO_STORE_FILE = path.join(DEMO_STORE_DIR, 'demo-requests.jsonl');

const INDUSTRIES = new Set([
  'Real Estate',
  'Education',
  'Insurance',
  'Healthcare',
  'Local Services',
  'B2B Sales',
  'Finance / Lending',
  'Other',
]);

const TEAM_SIZES = new Set(['1-5', '6-15', '16-50', '50+']);
const MONTHLY_LEADS = new Set(['Under 100', '100-500', '500-2000', '2000+']);
const CURRENT_METHODS = new Set(['Excel', 'WhatsApp', 'Another CRM', 'Nothing']);

function isValidIndianMobile(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const ten =
    digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : digits.length > 10
        ? digits.slice(-10)
        : digits;
  return /^[6-9]\d{9}$/.test(ten);
}

function normalizeIndianMobile(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return digits.slice(-10);
}

async function persistDemoRequest(record) {
  await fs.mkdir(DEMO_STORE_DIR, { recursive: true });
  await fs.appendFile(DEMO_STORE_FILE, `${JSON.stringify(record)}\n`, 'utf8');
}

/**
 * Public CRM demo request — marketing site only.
 * Does not touch auth, companies, or CRM workspace data.
 */
export const submitDemoRequest = asyncHandler(async (req, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  const businessName = String(req.body?.businessName || '').trim();
  const mobile = String(req.body?.mobile || '').trim();
  const industry = String(req.body?.industry || '').trim();
  const salesTeamSize = String(req.body?.salesTeamSize || '').trim();
  const monthlyLeads = String(req.body?.monthlyLeads || '').trim();
  const currentMethod = String(req.body?.currentMethod || '').trim();

  if (!fullName || fullName.length < 2) {
    return res.status(400).json({ success: false, message: 'Full name is required' });
  }
  if (!businessName || businessName.length < 2) {
    return res.status(400).json({ success: false, message: 'Business name is required' });
  }
  if (!isValidIndianMobile(mobile)) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid 10-digit Indian mobile number',
    });
  }
  if (!INDUSTRIES.has(industry)) {
    return res.status(400).json({ success: false, message: 'Select a valid industry' });
  }
  if (!TEAM_SIZES.has(salesTeamSize)) {
    return res.status(400).json({ success: false, message: 'Select a valid sales team size' });
  }
  if (!MONTHLY_LEADS.has(monthlyLeads)) {
    return res.status(400).json({ success: false, message: 'Select monthly lead volume' });
  }
  if (!CURRENT_METHODS.has(currentMethod)) {
    return res.status(400).json({
      success: false,
      message: 'Select how you manage leads today',
    });
  }

  const mobileNorm = normalizeIndianMobile(mobile);
  const record = {
    id: `demo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    fullName,
    businessName,
    mobile: mobileNorm,
    industry,
    salesTeamSize,
    monthlyLeads,
    currentMethod,
    source: 'crm-landing',
    ip: req.ip || null,
    userAgent: String(req.get('user-agent') || '').slice(0, 240) || null,
  };

  await persistDemoRequest(record);

  const subject = `[CRM Demo] ${businessName} · ${fullName}`;
  const text = [
    'New Pexbit CRM demo request',
    '',
    `Name: ${fullName}`,
    `Business: ${businessName}`,
    `Mobile: +91 ${mobileNorm}`,
    `Industry: ${industry}`,
    `Sales team size: ${salesTeamSize}`,
    `Monthly leads: ${monthlyLeads}`,
    `Current method: ${currentMethod}`,
    `Submitted: ${record.createdAt}`,
    `Request ID: ${record.id}`,
  ].join('\n');

  const html = `
    <h2>New Pexbit CRM demo request</h2>
    <table style="border-collapse:collapse;font-family:sans-serif;font-size:14px">
      <tr><td style="padding:4px 12px 4px 0"><strong>Name</strong></td><td>${escapeHtml(fullName)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Business</strong></td><td>${escapeHtml(businessName)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Mobile</strong></td><td>+91 ${escapeHtml(mobileNorm)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Industry</strong></td><td>${escapeHtml(industry)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Team size</strong></td><td>${escapeHtml(salesTeamSize)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Monthly leads</strong></td><td>${escapeHtml(monthlyLeads)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Current method</strong></td><td>${escapeHtml(currentMethod)}</td></tr>
      <tr><td style="padding:4px 12px 4px 0"><strong>Request ID</strong></td><td>${escapeHtml(record.id)}</td></tr>
    </table>
  `;

  let emailSent = false;
  try {
    await sendCrmMail({
      to: brand.supportEmail,
      subject,
      text,
      html,
    });
    emailSent = true;
  } catch (err) {
    // Submission is already persisted; do not fail the lead if SMTP is down.
    console.error('[demo-request] email failed', err?.message || err);
  }

  return res.status(201).json({
    success: true,
    message: emailSent
      ? 'Demo request received. Our team will contact you shortly.'
      : 'Demo request saved. Our team will contact you shortly.',
    data: { id: record.id, emailSent },
  });
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
