import http from 'k6/http';
import { check, sleep } from 'k6';

/**
 * Grafana k6 surface check: marketing, auth, dashboard, and data APIs.
 * Run against the throwaway test API on port 5001.
 */
export const options = {
  vus: 3,
  duration: '15s',
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1500'],
    checks: ['rate>0.99'],
  },
};

const root = (__ENV.API_ROOT || 'http://127.0.0.1:5001').replace(/\/$/, '');

http.setResponseCallback(http.expectedStatuses(200, 400));

export function setup() {
  const login = http.post(
    `${root}/api/auth/login`,
    JSON.stringify({
      email: __ENV.K6_EMAIL || 'thunder.admin@pexbit.test',
      password: __ENV.K6_PASSWORD || 'Test@1234A',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  const token = login.json('data.token');
  if (login.status !== 200 || !token) {
    throw new Error(`k6 login failed: ${login.status}`);
  }
  return { token };
}

function ok(res, name) {
  check(res, {
    [`${name} status 200`]: (r) => r.status === 200,
    [`${name} not 5xx`]: (r) => r.status < 500,
  });
}

export default function (data) {
  const auth = { headers: { Authorization: `Bearer ${data.token}` } };

  ok(http.get(`${root}/api/health`), 'health');
  ok(http.get(`${root}/api/auth/setup-status`), 'setup');
  ok(http.get(`${root}/api/billing/plans`), 'plans');
  ok(http.get(`${root}/api/billing/catalog`), 'catalog');

  const marketing = http.post(`${root}/api/marketing/demo-request`, JSON.stringify({}), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(marketing, {
    'marketing validation is 400': (r) => r.status === 400,
    'marketing validation not 5xx': (r) => r.status < 500,
  });

  ok(http.get(`${root}/api/auth/me`, auth), 'me');
  ok(http.get(`${root}/api/reports/dashboard`, auth), 'dashboard');
  ok(http.get(`${root}/api/leads`, auth), 'leads');
  ok(http.get(`${root}/api/employees`, auth), 'employees');
  ok(http.get(`${root}/api/calls`, auth), 'calls');
  ok(http.get(`${root}/api/follow-ups`, auth), 'followups');
  ok(http.get(`${root}/api/follow-ups/dashboard`, auth), 'followup-dashboard');
  ok(http.get(`${root}/api/bin`, auth), 'bin');
  ok(http.get(`${root}/api/teams`, auth), 'teams');
  ok(http.get(`${root}/api/calendar`, auth), 'calendar');
  ok(http.get(`${root}/api/notifications`, auth), 'notifications');
  ok(http.get(`${root}/api/settings`, auth), 'settings');
  ok(http.get(`${root}/api/organization-settings`, auth), 'org-settings');
  ok(http.get(`${root}/api/companies/me`, auth), 'company');
  ok(http.get(`${root}/api/billing/subscription`, auth), 'subscription');
  ok(http.get(`${root}/api/ai/status`, auth), 'ai');
  ok(http.get(`${root}/api/reports/employees`, auth), 'employee-report');
  ok(http.get(`${root}/api/reports/campaigns`, auth), 'campaigns');

  sleep(0.2);
}
