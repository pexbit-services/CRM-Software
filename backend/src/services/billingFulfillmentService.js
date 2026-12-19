import prisma from '../config/db.js';
import { createNotification } from './notificationService.js';
import { invoiceNumber, recordBillingInvoice } from './billingInvoiceService.js';
import { sendPexAiThankYouEmail, sendPlanThankYouEmail } from './billingEmailService.js';

async function payerForCompany(companyId, fallbackEmail) {
  const admin = await prisma.user.findFirst({
    where: { companyId, role: 'SUPER_ADMIN', status: 'ACTIVE' },
    select: { id: true, name: true, email: true },
  });
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { name: true, contactEmail: true },
  });
  return {
    admin,
    companyName: company?.name || 'your workspace',
    email: admin?.email || fallbackEmail || company?.contactEmail || null,
  };
}

async function notifyPayer(admin, title, message) {
  if (!admin?.id) return;
  await createNotification({
    userId: admin.id,
    type: 'ADMIN_NOTICE',
    title,
    message,
  });
}

export async function fulfillPlanPayment({ companyId, paymentId, orderId, quote, payerEmail }) {
  const payer = await payerForCompany(companyId, payerEmail);
  const recorded = await recordBillingInvoice(companyId, {
    id: invoiceNumber('PXB'),
    kind: 'PLAN',
    title: `${quote.packageKey || 'Plan'} · ${quote.seatCount || 1} seats · ${quote.months || ''} mo`,
    paymentId,
    orderId,
    subtotal: quote.total,
    gst: 0,
    gstPercent: 0,
    total: quote.total,
    payerEmail: payer.email,
    lines: [
      {
        label: `${quote.packageKey || 'Plan'} · ${quote.seatCount || 1} seats × ${quote.months || 0} months`,
        amount: quote.total,
      },
    ],
  });
  const invoice = recorded.invoice;
  if (!recorded.created) return invoice;

  await notifyPayer(
    payer.admin,
    'Plan payment received',
    `Your plan payment is confirmed. Invoice ${invoice.id} is available in Settings.`
  );

  try {
    await sendPlanThankYouEmail({
      to: payer.email,
      name: payer.admin?.name,
      companyName: payer.companyName,
      invoice,
    });
  } catch (err) {
    console.error('[Billing email] plan thank-you failed:', err.message);
  }
  return invoice;
}

export async function fulfillSeatPayment({ companyId, paymentId, orderId, quote, payerEmail }) {
  const payer = await payerForCompany(companyId, payerEmail);
  const recorded = await recordBillingInvoice(companyId, {
    id: invoiceNumber('PXB'),
    kind: 'SEATS',
    title: `Seat top-up · ${quote.addSeats} seats`,
    paymentId,
    orderId,
    subtotal: quote.total,
    gst: 0,
    total: quote.total,
    payerEmail: payer.email,
    lines: [{ label: `${quote.addSeats} extra seats`, amount: quote.total }],
  });
  const invoice = recorded.invoice;
  if (!recorded.created) return invoice;
  await notifyPayer(
    payer.admin,
    'Seat payment received',
    `Seat top-up is confirmed. Invoice ${invoice.id} is available in Settings.`
  );
  try {
    await sendPlanThankYouEmail({
      to: payer.email,
      name: payer.admin?.name,
      companyName: payer.companyName,
      invoice,
    });
  } catch (err) {
    console.error('[Billing email] seat thank-you failed:', err.message);
  }
  return invoice;
}

export async function fulfillAiPayment({ companyId, paymentId, orderId, quote, payerEmail }) {
  const payer = await payerForCompany(companyId, payerEmail);
  const recorded = await recordBillingInvoice(companyId, {
    id: invoiceNumber('AI'),
    kind: 'AI',
    title: 'Pex AI add-on',
    paymentId,
    orderId,
    subtotal: quote.base,
    gst: quote.gst,
    gstPercent: quote.gstPercent,
    total: quote.total,
    payerEmail: payer.email,
    lines: [
      { label: 'Pex AI add-on', amount: quote.base },
      { label: `GST (${quote.gstPercent}%)`, amount: quote.gst },
    ],
  });
  const invoice = recorded.invoice;
  if (!recorded.created) return invoice;

  await notifyPayer(
    payer.admin,
    'Thank you for Choosing Pex AI',
    `Pex AI is unlocked. Invoice ${invoice.id} is available in Settings.`
  );

  try {
    await sendPexAiThankYouEmail({
      to: payer.email,
      name: payer.admin?.name,
      companyName: payer.companyName,
      invoice,
    });
  } catch (err) {
    console.error('[Billing email] Pex AI thank-you failed:', err.message);
  }
  return invoice;
}
