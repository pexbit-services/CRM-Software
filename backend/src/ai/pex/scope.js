import prisma from '../../config/db.js';

export async function resolveAiScope(user) {
  if (!user?.companyId) {
    throw Object.assign(new Error('Company context required'), { statusCode: 403 });
  }
  if (user.role === 'SUPER_ADMIN' || user.role === 'MANAGER') {
    return { companyId: user.companyId, userIds: null, kind: 'company' };
  }
  if (user.designation === 'TEAM_LEADER') {
    const memberships = await prisma.teamMember.findMany({
      where: { userId: user.id, team: { companyId: user.companyId } },
      select: { teamId: true },
    });
    const teamIds = memberships.map((row) => row.teamId);
    if (!teamIds.length) {
      return { companyId: user.companyId, userIds: [user.id], kind: 'self' };
    }
    const members = await prisma.teamMember.findMany({
      where: { teamId: { in: teamIds }, team: { companyId: user.companyId } },
      select: { userId: true },
    });
    const userIds = [...new Set(members.map((row) => row.userId))];
    if (!userIds.includes(user.id)) userIds.push(user.id);
    return { companyId: user.companyId, userIds, kind: 'team' };
  }
  return { companyId: user.companyId, userIds: [user.id], kind: 'self' };
}

export function leadScopeWhere(scope) {
  const where = { companyId: scope.companyId, deletedAt: null };
  if (scope.userIds) where.assignedToId = { in: scope.userIds };
  return where;
}

export function callScopeWhere(scope) {
  const where = { companyId: scope.companyId, deletedAt: null };
  if (scope.userIds) where.employeeId = { in: scope.userIds };
  return where;
}
