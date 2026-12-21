import { describe, it, expect } from 'vitest';
import { seedTenant } from '../helpers/session.js';
import { api, authHeader } from '../helpers/http.js';
import prisma from '../../src/config/db.js';
import { WORKSPACE_SYNC_KEY } from '../../src/services/workspaceSyncService.js';

describe('workspace sync revision', () => {
  it('changes after a signed-in user saves workspace data', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN']);
    const token = tenant.tokens.SUPER_ADMIN;

    const before = await api().get('/api/sync/revision').set(authHeader(token));
    expect(before.status).toBe(200);
    expect(before.body.data.revision).toBeTruthy();

    const created = await api()
      .post('/api/leads')
      .set(authHeader(token))
      .send({ customerName: 'Sync Customer', phone: '9000000099', source: 'MANUAL' });
    expect(created.status).toBeLessThan(300);

    let after = before;
    for (let i = 0; i < 20; i += 1) {
      after = await api().get('/api/sync/revision').set(authHeader(token));
      if (after.body.data.revision !== before.body.data.revision) break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(after.status).toBe(200);
    expect(after.body.data.revision).not.toBe(before.body.data.revision);

    const settings = await api().get('/api/settings').set(authHeader(token));
    expect(settings.status).toBe(200);
    expect(settings.body.data[WORKSPACE_SYNC_KEY]).toBeUndefined();
  });

  it('does not expose another company revision', async () => {
    const alpha = await seedTenant(['SUPER_ADMIN']);
    const beta = await seedTenant(['SUPER_ADMIN']);

    await api()
      .post('/api/leads')
      .set(authHeader(alpha.tokens.SUPER_ADMIN))
      .send({ customerName: 'Alpha Sync', phone: '9000000088', source: 'MANUAL' });
    for (let i = 0; i < 20; i += 1) {
      const probe = await api().get('/api/sync/revision').set(authHeader(alpha.tokens.SUPER_ADMIN));
      if (probe.body.data.revision !== '0') break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    const alphaRev = await api()
      .get('/api/sync/revision')
      .set(authHeader(alpha.tokens.SUPER_ADMIN));
    const betaRev = await api().get('/api/sync/revision').set(authHeader(beta.tokens.SUPER_ADMIN));

    expect(alphaRev.body.data.revision).not.toBe(betaRev.body.data.revision);

    const betaRow = await prisma.setting.findUnique({
      where: {
        companyId_key: { companyId: beta.company.id, key: WORKSPACE_SYNC_KEY },
      },
    });
    expect(betaRow).toBeNull();
  });

  it('rejects revision reads without a session', async () => {
    const res = await api().get('/api/sync/revision');
    expect(res.status).toBe(401);
  });
});
