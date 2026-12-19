import { env } from '../../config/env.js';

const MODEL_DEFS = {
  lite: {
    key: 'lite',
    displayName: 'Pex AI Lite',
    description: 'Fastest. Best for quick questions.',
    envName: 'PEX_MODEL_LITE',
  },
  standard: {
    key: 'standard',
    displayName: 'Pex AI',
    description: 'Balanced. Best for everyday work.',
    envName: 'PEX_MODEL_STANDARD',
    isDefault: true,
  },
  pro: {
    key: 'pro',
    displayName: 'Pex AI Pro',
    description: 'Most capable. Best for deep analysis.',
    envName: 'PEX_MODEL_PRO',
  },
};

const EFFORT_DEFS = {
  low: {
    key: 'low',
    label: 'Low',
    maxToolCalls: 2,
    providerEffort: 'low',
    maxOutputTokens: 400,
    timeoutMs: 20000,
    criticPass: false,
    answerLength: 'short',
  },
  medium: {
    key: 'medium',
    label: 'Medium',
    recommended: true,
    maxToolCalls: 5,
    providerEffort: 'medium',
    maxOutputTokens: 800,
    timeoutMs: 35000,
    criticPass: false,
    answerLength: 'balanced',
  },
  high: {
    key: 'high',
    label: 'High',
    maxToolCalls: 8,
    providerEffort: 'high',
    maxOutputTokens: 1200,
    timeoutMs: 50000,
    criticPass: true,
    answerLength: 'detailed',
  },
  extra: {
    key: 'extra',
    label: 'Extra',
    maxToolCalls: 10,
    providerEffort: 'xhigh',
    maxOutputTokens: 1600,
    timeoutMs: 65000,
    criticPass: true,
    answerLength: 'detailed',
  },
  max: {
    key: 'max',
    label: 'Max',
    maxToolCalls: 15,
    providerEffort: 'max',
    maxOutputTokens: 2200,
    timeoutMs: 80000,
    criticPass: true,
    answerLength: 'thorough',
  },
};

const health = new Map();

function configuredProviderId(modelKey) {
  const def = MODEL_DEFS[modelKey];
  if (!def) return '';
  return String(process.env[def.envName] || '').trim();
}

export function listModelKeys() {
  return Object.keys(MODEL_DEFS);
}

export function getEffortProfile(effortKey) {
  return EFFORT_DEFS[effortKey] || null;
}

export function listEffortKeys() {
  return Object.keys(EFFORT_DEFS);
}

export function providerModelId(modelKey) {
  return configuredProviderId(modelKey);
}

export function modelSupportsEffort() {
  return true;
}

export function markModelHealth(modelKey, ok) {
  health.set(modelKey, Boolean(ok));
}

export function runStartupHealthCheck() {
  for (const key of listModelKeys()) {
    const id = configuredProviderId(key);
    const mock = env.aiProvider === 'mock' || process.env.NODE_ENV === 'test';
    const ready = Boolean(id) && (mock || Boolean(env.anthropicApiKey));
    markModelHealth(key, ready);
  }
}

export function isModelAvailable(modelKey) {
  if (!health.size) runStartupHealthCheck();
  return health.get(modelKey) === true;
}

export function publicModelCatalog({ role, proAccess }) {
  const elevated = role === 'SUPER_ADMIN' || role === 'MANAGER' || proAccess === 'everyone';
  return listModelKeys()
    .filter((key) => isModelAvailable(key))
    .map((key) => {
      const def = MODEL_DEFS[key];
      const locked = key === 'pro' && !elevated;
      return {
        key,
        displayName: def.displayName,
        description: def.description,
        isDefault: Boolean(def.isDefault),
        disabled: locked,
        disabledReason: locked ? 'Available to your Super Admin and Managers' : null,
      };
    });
}

export function publicEffortCatalog({ role, proAccess }) {
  const elevated = role === 'SUPER_ADMIN' || role === 'MANAGER' || proAccess === 'everyone';
  return listEffortKeys().map((key) => {
    const def = EFFORT_DEFS[key];
    const locked = key === 'max' && !elevated;
    return {
      key,
      label: def.label,
      recommended: Boolean(def.recommended),
      disabled: locked,
      disabledReason: locked ? 'Available to your Super Admin and Managers' : null,
      usageHint:
        key === 'high' || key === 'extra' || key === 'max' ? 'Uses more of your limit' : null,
    };
  });
}

export function assertModelEffortAllowed({ modelKey, effortKey, role, proAccess }) {
  if (!MODEL_DEFS[modelKey] || !EFFORT_DEFS[effortKey]) {
    return { ok: false, message: 'This option is available to your Super Admin and Managers.' };
  }
  if (!isModelAvailable(modelKey)) {
    return { ok: false, busy: true };
  }
  const elevated = role === 'SUPER_ADMIN' || role === 'MANAGER' || proAccess === 'everyone';
  if ((modelKey === 'pro' || effortKey === 'max') && !elevated) {
    return { ok: false, message: 'This option is available to your Super Admin and Managers.' };
  }
  return { ok: true };
}

export { MODEL_DEFS, EFFORT_DEFS };
