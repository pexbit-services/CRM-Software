import { bumpWorkspaceRevision } from '../services/workspaceSyncService.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function shouldBump(req, res) {
  if (!MUTATING.has(req.method)) return false;
  if (res.statusCode >= 400) return false;
  if (!req.companyId) return false;
  const path = req.originalUrl || req.url || '';
  if (path.includes('/sync/')) return false;
  if (path.includes('/auth/login') || path.includes('/auth/register')) return false;
  return true;
}

/** After a successful workspace write, mark the company revision so other sessions refresh. */
export function trackWorkspaceSync(req, res, next) {
  res.on('finish', () => {
    if (!shouldBump(req, res)) return;
    void bumpWorkspaceRevision(req.companyId).catch((err) => {
      console.warn('[sync] revision bump failed:', err.message);
    });
  });
  next();
}
