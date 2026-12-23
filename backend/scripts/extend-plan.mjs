/**
 * Extend one workspace's plan. Run from the backend folder:
 *   npm run plan:extend -- <ID> [days]      (days defaults to 5)
 *   npm run plan:extend -- <ID> --check     (show only, change nothing)
 * ID can be a company, user or subscription ID and must match exactly.
 */
/* global process, console */
import prisma from '../src/config/db.js';
import { hasWorkspaceAccess, trialEndsAtFor } from '../src/utils/subscriptionAccess.js';
import { extendedRenewsAt, extensionBlocker } from '../src/utils/planExtension.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const [id, daysArg = '5'] = args.filter((arg) => arg !== '--check');

const india = (date) =>
  date ? new Date(date).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '-';

async function findCompany(value) {
  const user = await prisma.user.findUnique({
    where: { id: value },
    select: { companyId: true },
  });
  const sub = await prisma.workspaceSubscription.findUnique({
    where: { id: value },
    select: { companyId: true },
  });
  return prisma.company.findUnique({
    where: { id: user?.companyId || sub?.companyId || value },
    include: { subscription: true, _count: { select: { users: true } } },
  });
}

function show(title, company) {
  const sub = company.subscription;
  const end = sub?.status === 'TRIAL' ? trialEndsAtFor(company) : sub?.renewsAt;
  console.log(`\n${title}`);
  console.log(`  Company : ${company.name} (${company._count.users} users)`);
  console.log(`  ID      : ${company.id}`);
  console.log(`  Plan    : ${sub?.tier || company.plan} [${(sub?.modules || []).join(', ')}]`);
  console.log(`  Status  : ${sub?.status || '-'}`);
  console.log(`  Ends    : ${india(end)} IST`);
  console.log(`  Access  : ${hasWorkspaceAccess(company) ? 'ON' : 'OFF (expired)'}`);
}

async function main() {
  if (!id || !UUID.test(id)) {
    throw new Error('Give the full ID, for example: npm run plan:extend -- <ID> 5');
  }
  const company = await findCompany(id);
  if (!company) throw new Error('No company found for this ID. Nothing changed.');
  show(checkOnly ? 'Current plan' : 'Before', company);
  if (checkOnly) return;

  const blocker = extensionBlocker(company);
  if (blocker) throw new Error(`${blocker} Nothing changed.`);

  const renewsAt = extendedRenewsAt({
    subscription: company.subscription,
    trialEndsAt: trialEndsAtFor(company),
    days: Number(daysArg),
  });
  await prisma.workspaceSubscription.update({
    where: { companyId: company.id },
    data: { status: 'ACTIVE', renewsAt },
  });
  show('After', await findCompany(company.id));
}

try {
  await main();
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
