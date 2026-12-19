import prisma from '../../config/db.js';
import { computeLeadScore } from './leadScore.js';
import { alertsWritable } from './alertStore.js';

export const SHADOW_MIN_CLOSED = 300;
export const SHADOW_MIN_CONVERTED = 50;

const CLOSED = ['CONVERTED', 'LOST', 'NOT_INTERESTED'];

function features(lead, extras = {}) {
  return {
    stage: computeLeadScore({ status: lead.status, source: lead.source }).score,
    sourceReferral: String(lead.source || '').toUpperCase() === 'REFERRAL' ? 1 : 0,
    calls: Number(extras.calls || 0),
    answered: Number(extras.answered || 0),
    followUps: Number(extras.followUps || 0),
  };
}

function predict(weights, feat) {
  const z =
    (weights.bias || 0) +
    (weights.stage || 0) * (feat.stage / 100) +
    (weights.sourceReferral || 0) * feat.sourceReferral +
    (weights.calls || 0) * Math.min(feat.calls, 10) +
    (weights.answered || 0) * Math.min(feat.answered, 10) +
    (weights.followUps || 0) * Math.min(feat.followUps, 10);
  const p = 1 / (1 + Math.exp(-z));
  return Math.max(0, Math.min(99, Math.round(p * 100)));
}

function accuracy(rows, pick) {
  if (!rows.length) return 0;
  let hit = 0;
  for (const row of rows) {
    const guessed = pick(row) >= 50;
    const actual = row.label === 1;
    if (guessed === actual) hit += 1;
  }
  return hit / rows.length;
}

export function trainShadowModel(
  samples,
  { minClosed = SHADOW_MIN_CLOSED, minConverted = SHADOW_MIN_CONVERTED } = {}
) {
  const closed = samples.filter((row) => row.closed);
  const converted = closed.filter((row) => row.label === 1);
  if (closed.length < minClosed || converted.length < minConverted) {
    return {
      status: 'INSUFFICIENT',
      closedCount: closed.length,
      convertedCount: converted.length,
      beatsBaseline: false,
      weights: null,
    };
  }
  const ordered = [...closed].sort((a, b) => new Date(a.at) - new Date(b.at));
  const cut = Math.max(1, Math.floor(ordered.length * 0.7));
  const train = ordered.slice(0, cut);
  const test = ordered.slice(cut);
  const weights = {
    bias: -0.4,
    stage: 1.2,
    sourceReferral: 0.3,
    calls: 0.05,
    answered: 0.08,
    followUps: 0.04,
  };
  for (let step = 0; step < 40; step += 1) {
    for (const row of train) {
      const feat = row.features;
      const p = predict(weights, feat) / 100;
      const err = row.label - p;
      weights.bias += 0.05 * err;
      weights.stage += 0.05 * err * (feat.stage / 100);
      weights.sourceReferral += 0.05 * err * feat.sourceReferral;
      weights.calls += 0.05 * err * Math.min(feat.calls, 10);
      weights.answered += 0.05 * err * Math.min(feat.answered, 10);
      weights.followUps += 0.05 * err * Math.min(feat.followUps, 10);
    }
  }
  const baselineAccuracy = accuracy(test, (row) => row.ruleScore);
  const modelAccuracy = accuracy(test, (row) => predict(weights, row.features));
  return {
    status: 'READY',
    closedCount: closed.length,
    convertedCount: converted.length,
    baselineAccuracy,
    modelAccuracy,
    beatsBaseline: modelAccuracy > baselineAccuracy,
    weights,
  };
}

async function extrasForLead(leadId) {
  const [calls, answered, followUps] = await Promise.all([
    prisma.callLog.count({ where: { leadId, deletedAt: null } }),
    prisma.callLog.count({ where: { leadId, deletedAt: null, callStatus: 'ANSWERED' } }),
    prisma.followUp.count({ where: { leadId, deletedAt: null } }),
  ]);
  return { calls, answered, followUps };
}

export function ruleWhy(lead) {
  const scored = computeLeadScore(lead);
  return {
    score: scored.score,
    tier: scored.tier,
    reasons: [
      `Stage ${lead?.status || 'NEW'}`,
      lead?.source ? `Source ${lead.source}` : 'Source not set',
    ],
  };
}

export async function refreshShadowScores(companyId, options = {}) {
  if (!(await alertsWritable()) || !companyId) return null;
  const leads = await prisma.lead.findMany({
    where: { companyId, deletedAt: null },
    select: {
      id: true,
      status: true,
      source: true,
      createdAt: true,
    },
  });
  const samples = [];
  for (const lead of leads) {
    const extras = await extrasForLead(lead.id);
    const closed = CLOSED.includes(lead.status);
    samples.push({
      leadId: lead.id,
      closed,
      label: lead.status === 'CONVERTED' ? 1 : 0,
      at: lead.createdAt,
      ruleScore: computeLeadScore(lead).score,
      features: features(closed ? { ...lead, status: 'CONTACTED' } : lead, extras),
      lead,
      extras,
    });
  }
  const trained = trainShadowModel(samples, options);
  const existing = await prisma.pexShadowModel.findUnique({ where: { companyId } });
  const optedIn = Boolean(existing?.optedIn && trained.beatsBaseline);
  await prisma.pexShadowModel.upsert({
    where: { companyId },
    update: {
      status: trained.status,
      closedCount: trained.closedCount,
      convertedCount: trained.convertedCount,
      baselineAccuracy: trained.baselineAccuracy ?? null,
      modelAccuracy: trained.modelAccuracy ?? null,
      beatsBaseline: trained.beatsBaseline,
      optedIn,
      weights: trained.weights,
      trainedAt: new Date(),
    },
    create: {
      companyId,
      status: trained.status,
      closedCount: trained.closedCount,
      convertedCount: trained.convertedCount,
      baselineAccuracy: trained.baselineAccuracy ?? null,
      modelAccuracy: trained.modelAccuracy ?? null,
      beatsBaseline: trained.beatsBaseline,
      optedIn: false,
      weights: trained.weights,
      trainedAt: new Date(),
    },
  });

  if (trained.weights) {
    for (const sample of samples) {
      if (CLOSED.includes(sample.lead.status)) continue;
      const shadow = predict(trained.weights, features(sample.lead, sample.extras));
      await prisma.pexShadowScore.upsert({
        where: { leadId: sample.leadId },
        update: {
          ruleScore: sample.ruleScore,
          shadowScore: shadow,
          why: { features: ['stage', 'source', 'calls', 'answered', 'follow-ups'] },
        },
        create: {
          companyId,
          leadId: sample.leadId,
          ruleScore: sample.ruleScore,
          shadowScore: shadow,
          why: { features: ['stage', 'source', 'calls', 'answered', 'follow-ups'] },
        },
      });
    }
  }
  return trained;
}

export async function visibleLeadScore(companyId, lead) {
  const rule = computeLeadScore(lead);
  try {
    if (!(await alertsWritable())) return rule;
    const model = await prisma.pexShadowModel.findUnique({ where: { companyId } });
    if (!model?.optedIn || !model.beatsBaseline || !model.weights) return rule;
    const shadow = await prisma.pexShadowScore.findUnique({ where: { leadId: lead.id } });
    if (!shadow) return rule;
    const score = shadow.shadowScore;
    if (score >= 75) return { score, tier: 'hot' };
    if (score >= 50) return { score, tier: 'warm' };
    return { score, tier: 'cold' };
  } catch {
    return rule;
  }
}

export async function shadowViewForAdmin(companyId, lead) {
  const why = ruleWhy(lead);
  try {
    if (!(await (await import('./alertStore.js')).alertTablesReady())) {
      return { rule: why, shadow: null };
    }
    const [model, shadow] = await Promise.all([
      prisma.pexShadowModel.findUnique({ where: { companyId } }),
      prisma.pexShadowScore.findUnique({ where: { leadId: lead.id } }),
    ]);
    return {
      rule: why,
      shadow: shadow
        ? {
            score: shadow.shadowScore,
            ruleScore: shadow.ruleScore,
            optedIn: Boolean(model?.optedIn),
            beatsBaseline: Boolean(model?.beatsBaseline),
            status: model?.status || 'INSUFFICIENT',
          }
        : {
            score: null,
            optedIn: Boolean(model?.optedIn),
            beatsBaseline: Boolean(model?.beatsBaseline),
            status: model?.status || 'INSUFFICIENT',
          },
    };
  } catch {
    return { rule: why, shadow: null };
  }
}

export async function setShadowOptIn(companyId, optedIn) {
  if (!(await alertsWritable())) {
    const err = new Error(
      'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).'
    );
    err.statusCode = 503;
    throw err;
  }
  const model = await prisma.pexShadowModel.findUnique({ where: { companyId } });
  if (optedIn && (!model || !model.beatsBaseline)) {
    const err = new Error('The learned score is not ready to replace the current score.');
    err.statusCode = 409;
    throw err;
  }
  return prisma.pexShadowModel.upsert({
    where: { companyId },
    update: { optedIn: Boolean(optedIn) },
    create: { companyId, optedIn: false, status: 'INSUFFICIENT' },
  });
}
