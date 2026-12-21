import { describe, it, expect } from 'vitest';
import prisma from '../../src/config/db.js';
import { seedTenant } from '../helpers/session.js';
import { api, authHeader } from '../helpers/http.js';

describe('notification clear', () => {
  it('lets a user clear only their own notifications', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN', 'SALES_EXECUTIVE']);
    const other = await seedTenant(['SALES_EXECUTIVE']);

    const mine = await prisma.notification.create({
      data: {
        userId: tenant.users.SALES_EXECUTIVE.id,
        type: 'LEAD_ASSIGNED',
        title: 'New lead assigned',
        message: 'A lead was assigned to you.',
      },
    });
    const keep = await prisma.notification.create({
      data: {
        userId: tenant.users.SUPER_ADMIN.id,
        type: 'FOLLOW_UP_REMINDER',
        title: 'Follow-up reminder',
        message: 'A follow-up is due today.',
      },
    });
    const foreign = await prisma.notification.create({
      data: {
        userId: other.users.SALES_EXECUTIVE.id,
        type: 'LEAD_ASSIGNED',
        title: 'New lead assigned',
        message: 'A lead was assigned to you.',
      },
    });

    const blocked = await api()
      .delete(`/api/notifications/${foreign.id}`)
      .set(authHeader(tenant.tokens.SALES_EXECUTIVE));
    expect(blocked.status).toBe(200);
    expect(await prisma.notification.findUnique({ where: { id: foreign.id } })).toBeTruthy();

    const removed = await api()
      .delete(`/api/notifications/${mine.id}`)
      .set(authHeader(tenant.tokens.SALES_EXECUTIVE));
    expect(removed.status).toBe(200);
    expect(await prisma.notification.findUnique({ where: { id: mine.id } })).toBeNull();

    const cleared = await api()
      .delete('/api/notifications/clear')
      .set(authHeader(tenant.tokens.SALES_EXECUTIVE));
    expect(cleared.status).toBe(200);
    expect(
      await prisma.notification.count({ where: { userId: tenant.users.SALES_EXECUTIVE.id } })
    ).toBe(0);
    expect(await prisma.notification.findUnique({ where: { id: keep.id } })).toBeTruthy();
    expect(await prisma.notification.findUnique({ where: { id: foreign.id } })).toBeTruthy();
  });
});
