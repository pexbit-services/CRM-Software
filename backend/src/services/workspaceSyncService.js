import { randomUUID } from 'crypto';
import prisma from '../config/db.js';
import { invalidateDashboardCaches } from '../utils/cache.js';

export const WORKSPACE_SYNC_KEY = 'workspace.sync.revision';

export function isWorkspaceSyncKey(key) {
  return key === WORKSPACE_SYNC_KEY;
}

export async function readWorkspaceRevision(companyId) {
  if (!companyId) return '0';
  const row = await prisma.setting.findUnique({
    where: { companyId_key: { companyId, key: WORKSPACE_SYNC_KEY } },
    select: { value: true },
  });
  return row?.value || '0';
}

export async function bumpWorkspaceRevision(companyId) {
  if (!companyId) return '0';
  const revision = `${Date.now()}:${randomUUID().slice(0, 8)}`;
  await prisma.setting.upsert({
    where: { companyId_key: { companyId, key: WORKSPACE_SYNC_KEY } },
    update: { value: revision },
    create: { companyId, key: WORKSPACE_SYNC_KEY, value: revision },
  });
  await invalidateDashboardCaches(companyId);
  return revision;
}
