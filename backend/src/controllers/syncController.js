import { asyncHandler } from '../utils/asyncHandler.js';
import { readWorkspaceRevision } from '../services/workspaceSyncService.js';

export const getWorkspaceRevision = asyncHandler(async (req, res) => {
  const revision = await readWorkspaceRevision(req.companyId);
  res.json({ success: true, data: { revision } });
});
