import prisma from '../../config/db.js';
import { resolveDateRange } from './dates.js';
import { leadScopeWhere, callScopeWhere } from './scope.js';

export async function topPriorities(scope) {
  const today = resolveDateRange('today');
  const items = [];

  const overdue = await prisma.followUp.findMany({
    where: {
      deletedAt: null,
      isCompleted: false,
      scheduledAt: { lt: today.from },
      lead: leadScopeWhere(scope),
      ...(scope.userIds ? { employeeId: { in: scope.userIds } } : {}),
    },
    include: { lead: { select: { id: true, customerName: true } } },
    orderBy: { scheduledAt: 'asc' },
    take: 3,
  });
  for (const row of overdue) {
    items.push({
      customerId: row.lead?.id,
      name: row.lead?.customerName,
      reason: 'Overdue follow-up',
    });
  }

  if (items.length < 3) {
    const missed = await prisma.callLog.findMany({
      where: {
        ...callScopeWhere(scope),
        callStartTime: { gte: today.from, lte: today.to },
        OR: [{ callType: 'MISSED' }, { callStatus: 'MISSED' }],
      },
      include: { lead: { select: { id: true, customerName: true } } },
      take: 3,
    });
    const { missedCallWasReturned } = await import('./missedCallAlerts.js');
    for (const row of missed) {
      if (items.length >= 3) break;
      if (await missedCallWasReturned(row)) continue;
      items.push({
        customerId: row.lead?.id,
        name: row.lead?.customerName || 'Missed call',
        reason: 'Missed call not returned',
      });
    }
  }

  if (items.length < 3 && scope.kind !== 'self') {
    const waiting = await prisma.lead.findMany({
      where: { companyId: scope.companyId, deletedAt: null, assignedToId: null },
      take: 3,
    });
    for (const lead of waiting) {
      if (items.length >= 3) break;
      items.push({ customerId: lead.id, name: lead.customerName, reason: 'Waiting for an owner' });
    }
  }

  return items.slice(0, 3);
}
