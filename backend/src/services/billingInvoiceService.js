import prisma from '../config/db.js';

const INVOICE_KEY = 'billing_invoices';

function parseInvoices(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function listBillingInvoices(companyId) {
  const row = await prisma.setting.findUnique({
    where: { companyId_key: { companyId, key: INVOICE_KEY } },
  });
  return parseInvoices(row?.value).sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
  );
}

export async function recordBillingInvoice(companyId, invoice) {
  const existing = await listBillingInvoices(companyId);
  if (invoice.paymentId && existing.some((row) => row.paymentId === invoice.paymentId)) {
    return { invoice: existing.find((row) => row.paymentId === invoice.paymentId), created: false };
  }
  const next = [
    {
      id: invoice.id,
      kind: invoice.kind,
      title: invoice.title,
      paymentId: invoice.paymentId || null,
      orderId: invoice.orderId || null,
      currency: 'INR',
      subtotal: invoice.subtotal,
      gst: invoice.gst || 0,
      gstPercent: invoice.gstPercent || 0,
      total: invoice.total,
      paidAt: invoice.paidAt || new Date().toISOString(),
      payerEmail: invoice.payerEmail || null,
      lines: invoice.lines || [],
    },
    ...existing,
  ].slice(0, 50);

  await prisma.setting.upsert({
    where: { companyId_key: { companyId, key: INVOICE_KEY } },
    create: { companyId, key: INVOICE_KEY, value: JSON.stringify(next) },
    update: { value: JSON.stringify(next) },
  });
  return { invoice: next[0], created: true };
}

export function invoiceNumber(prefix = 'PXB') {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const tail = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${stamp}-${tail}`;
}
