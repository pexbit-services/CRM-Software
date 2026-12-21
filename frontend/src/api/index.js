import client from './client';

export const authApi = {
  setupStatus: () => client.get('/auth/setup-status'),
  sendEmailOtp: (data) => client.post('/auth/email-otp/send', data),
  verifyEmailOtp: (data) => client.post('/auth/email-otp/verify', data),
  sendForgotPasswordOtp: (data) => client.post('/auth/forgot-password/send', data),
  verifyForgotPasswordOtp: (data) => client.post('/auth/forgot-password/verify', data),
  resetForgotPassword: (data) => client.post('/auth/forgot-password/reset', data),
  sendPhoneOtp: (data) => client.post('/auth/phone-otp/send', data),
  verifyPhoneOtp: (data) => client.post('/auth/phone-otp/verify', data),
  register: (data) => client.post('/auth/register', data),
  login: (data) => client.post('/auth/login', data),
  oauthProviders: () => client.get('/auth/oauth/providers'),
  me: () => client.get('/auth/me'),
  /** Fire-and-forget: one-time welcome email after first dashboard load. */
  triggerWelcome: () => client.post('/auth/triggers/welcome'),
  updateProfile: (data) => client.patch('/auth/profile', data),
  logout: () => client.post('/auth/logout'),
};

export const billingApi = {
  plans: () => client.get('/billing/plans'),
  catalog: () => client.get('/billing/catalog'),
  quote: (data) => client.post('/billing/quote', data),
  confirmPayment: (data) => client.post('/billing/confirm-payment', data),
  activate: (data) => client.post('/billing/activate', data),
  subscription: () => client.get('/billing/subscription'),
  checkout: (data) => client.post('/billing/checkout', data),
  checkoutPublic: (data) => client.post('/billing/checkout/public', data),
  seatCheckout: (data) => client.post('/billing/seats/checkout', data),
  seatConfirm: (data) => client.post('/billing/seats/confirm', data),
  invoices: () => client.get('/billing/invoices'),
  aiCheckout: () => client.post('/billing/ai/checkout'),
  aiConfirm: (data) => client.post('/billing/ai/confirm', data),
};

export const ivrApi = {
  providers: () => client.get('/ivr/providers'),
  getIntegration: () => client.get('/ivr/integration'),
  saveIntegration: (data) => client.put('/ivr/integration', data),
  testIntegration: () => client.post('/ivr/integration/test'),
  webhookInfo: () => client.get('/ivr/webhook-info'),
  rotateWebhookSecret: () => client.post('/ivr/webhook-secret/rotate'),
};

export const companiesApi = {
  getMe: () => client.get('/companies/me'),
  updateMe: (data) => client.patch('/companies/me', data),
};

export const employeesApi = {
  list: (params) => client.get('/employees', { params }),
  create: (data) => client.post('/employees', data),
  import: (data) => client.post('/employees/import', data),
  previewImport: (data) => client.post('/employees/import/preview', data),
  update: (id, data) => client.put(`/employees/${id}`, data),
  remove: (id) => client.delete(`/employees/${id}`),
  updateMyPresence: (presenceStatus) => client.patch('/employees/me/presence', { presenceStatus }),
};

export const teamsApi = {
  list: () => client.get('/teams'),
  create: (data) => client.post('/teams', data),
  addMember: (teamId, userId) => client.post(`/teams/${teamId}/members`, { userId }),
  removeMember: (teamId, userId) => client.delete(`/teams/${teamId}/members/${userId}`),
  setAssignmentTeam: (data) => client.put('/teams/assignment-team', data),
  assignWaiting: (data) => client.post('/teams/assign-waiting', data),
};

export const leadsApi = {
  list: (params) => client.get('/leads', { params }),
  get: (id) => client.get(`/leads/${id}`),
  create: (data) => client.post('/leads', data),
  bulkImport: (data) => client.post('/leads/bulk-import', data),
  update: (id, data) => client.put(`/leads/${id}`, data),
  remove: (id) => client.delete(`/leads/${id}`),
  assign: (id, employeeId) => client.post(`/leads/${id}/assign`, { employeeId }),
  addNote: (id, content) => client.post(`/leads/${id}/notes`, { content }),
  addFollowUp: (id, data) => client.post(`/leads/${id}/follow-up`, data),
  bulkDelete: (ids) => client.post('/leads/bulk-delete', { ids }),
  activities: (id) => client.get(`/leads/${id}/activities`),
};

export const callsApi = {
  list: (params) => client.get('/calls', { params }),
  get: (id) => client.get(`/calls/${id}`),
  getRecording: (id) => client.get(`/calls/${id}/recording`),
  initiate: (data) => client.post('/calls/initiate', data),
};

export const reportsApi = {
  dashboard: (params) => client.get('/reports/dashboard', { params }),
  employees: (params) => client.get('/reports/employees', { params }),
  calls: (params) => client.get('/reports/calls', { params }),
  conversions: (params) => client.get('/reports/conversions', { params }),
  exportEmployees: () => client.get('/reports/employees/export', { responseType: 'blob' }),
  employeePerformance: (employeeId, params) =>
    client.get(`/reports/employees/${employeeId}/performance`, { params }),
  teamPerformance: (teamId, params) =>
    client.get(`/reports/teams/${teamId}/performance`, { params }),
  leadSources: () => client.get('/reports/lead-sources'),
  campaigns: (params) => client.get('/reports/campaigns', { params }),
};

export const followUpsApi = {
  list: (params) => client.get('/follow-ups', { params }),
  dashboard: (params) => client.get('/follow-ups/dashboard', { params }),
  complete: (id) => client.patch(`/follow-ups/${id}/complete`),
};

export const calendarApi = {
  list: (params) => client.get('/calendar', { params }),
  create: (data) => client.post('/calendar', data),
  remove: (id) => client.delete(`/calendar/${id}`),
};

export const syncApi = {
  revision: () => client.get('/sync/revision'),
};

export const notificationsApi = {
  list: (params) => client.get('/notifications', { params }),
  markRead: (id) => client.patch(`/notifications/${id}/read`),
  markAllRead: () => client.patch('/notifications/read-all'),
  remove: (id) => client.delete(`/notifications/${id}`),
  clearAll: () => client.delete('/notifications/clear'),
  broadcast: (data) => client.post('/notifications/broadcast', data),
  shareReport: (data) => client.post('/notifications/share-report', data),
  systemStatus: () => client.get('/notifications/system-status'),
  markHandled: (id) => client.post(`/notifications/${id}/handled`),
  saveDailyPref: (data) => client.put('/notifications/daily-pref', data),
};

export const settingsApi = {
  get: () => client.get('/settings'),
  update: (data) => client.put('/settings', data),
  assignSuperAdmin: (data) => client.post('/settings/super-admin', data),
  usersForPromotion: () => client.get('/settings/users-for-promotion'),
};

export const organizationSettingsApi = {
  get: () => client.get('/organization-settings'),
  update: (data) => client.put('/organization-settings', data),
  uploadLogo: (data) => client.post('/organization-settings/logo', data),
  reset: () => client.post('/organization-settings/reset'),
};

export const aiApi = {
  status: () => client.get('/ai/status'),
  askAdvisor: (data) => client.post('/ai/advisor/ask', data),
  listConversations: (params) => client.get('/ai/conversations', { params }),
  getConversation: (id) => client.get(`/ai/conversations/${id}`),
  suggestFollowUp: (leadId) => client.post(`/ai/follow-up-draft/${leadId}`),
  pulse: (leadId) => client.post(`/ai/pulse/${leadId}`),
  getJob: (jobId) => client.get(`/ai/jobs/${jobId}`),
  listJobs: (params) => client.get('/ai/jobs', { params }),
  pexCatalog: () => client.get('/ai/pex/catalog'),
  savePexPreference: (data) => client.put('/ai/pex/preference', data),
  pexPriorities: () => client.get('/ai/pex/priorities'),
  pexFeedback: (data) => client.post('/ai/pex/feedback', data),
  pexUsage: () => client.get('/ai/pex/usage'),
  savePexProAccess: (data) => client.put('/ai/pex/pro-access', data),
  savePexCallSummaries: (data) => client.put('/ai/pex/call-summaries', data),
  savePexShadowScore: (data) => client.put('/ai/pex/shadow-score', data),
  pexCallTranscript: (callId) => client.get(`/ai/pex/calls/${callId}/transcript`),
  pexCallSummaryFeedback: (id, data) => client.post(`/ai/pex/call-summaries/${id}/feedback`, data),
  pexConversations: () => client.get('/ai/pex/conversations'),
  pexConversation: (id) => client.get(`/ai/pex/conversations/${id}`),
  deletePexConversation: (id) => client.delete(`/ai/pex/conversations/${id}`),
  confirmPexAction: (id) => client.post(`/ai/pex/actions/${id}/confirm`),
  rejectPexAction: (id) => client.post(`/ai/pex/actions/${id}/reject`),
};

export const binApi = {
  list: (params) => client.get('/bin', { params }),
  restore: (batchId) => client.post(`/bin/${batchId}/restore`),
  remove: (batchId) => client.delete(`/bin/${batchId}`),
  empty: () => client.post('/bin/empty'),
};

/** Public marketing site — no auth token required. */
export const marketingApi = {
  submitDemoRequest: (data) => client.post('/marketing/demo-request', data),
};

/** Poll an AI job until DONE/FAILED or timeout (ms). */
export async function pollAiJob(jobId, { intervalMs = 1500, timeoutMs = 90000 } = {}) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const res = await aiApi.getJob(jobId);
    const job = res.data?.data;
    if (!job) throw new Error('AI job missing');
    if (job.status === 'DONE' || job.status === 'FAILED') return job;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('AI job timed out — check the worker is running');
}
