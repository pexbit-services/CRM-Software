import { describe, it, expect } from 'vitest';
import { api } from '../helpers/http.js';
import { seedTenant } from '../helpers/session.js';
import { createLeadFactory } from '../factories/leadFactory.js';

describe('Dashboard chart data', () => {
  it('returns daily and flow data for the signed-in company only', async () => {
    const { auth, company, users } = await seedTenant(['SUPER_ADMIN', 'TELECALLER']);
    const other = await seedTenant(['SUPER_ADMIN']);
    await createLeadFactory(company.id, {
      phone: '9000000601',
      assignedToId: users.TELECALLER.id,
      status: 'ASSIGNED',
    });
    await createLeadFactory(other.company.id, { phone: '9000000602' });

    const res = await api().get('/api/reports/dashboard').set(auth('SUPER_ADMIN'));

    expect(res.status).toBe(200);
    expect(res.body.data.chartDaily.length).toBeGreaterThan(0);
    const total = res.body.data.chartFlow.reduce((sum, row) => sum + row.count, 0);
    expect(total).toBe(1);
  });
});
