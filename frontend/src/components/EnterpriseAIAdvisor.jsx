import { useCallback, useMemo, useState } from 'react';
import GraphSwitcher from './dashboard/GraphSwitcher';
import RefreshVeil from './RefreshVeil';
import { HealthGauge, MetricBars } from './dashboard/PipelineGraphs';
import { Link, useNavigate } from 'react-router-dom';
import { buildAdvisorState } from '../utils/enterpriseAdvisorEngine';
import { useToast } from '../context/ToastContext';
import { funnelStageKeys } from '../utils/leadScore';
import { STATUS_LABELS } from '../utils/constants';
import EmptyMotionAvatar from './dashboard/EmptyMotionAvatar';

const unnamedOwner = (row) => (row.assignedToId ? 'Teammate' : 'Unassigned');

/**
 * Company-scoped pipeline desk — live counts from /reports/dashboard + follow-up stats.
 * Visual: stage funnel (Zoho-inspired, not a clone) with bottom→top reveal.
 */
export default function EnterpriseAIAdvisor({
  data = {},
  followUps = [],
  followUpStats = null,
  missedFollowUps = [],
  employees = [],
  statusLabels = STATUS_LABELS,
  chartKey = 'crm-chart-type:pipeline',
  ownerName = unnamedOwner,
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [activeMissionId, setActiveMissionId] = useState(null);

  const state = useMemo(
    () =>
      buildAdvisorState({
        data,
        followUps,
        followUpStats,
        missedFollowUps,
        employees,
      }),
    [data, followUps, followUpStats, missedFollowUps, employees]
  );

  const funnel = useMemo(() => {
    const byStatus = new Map(
      (data?.statusBreakdown || []).map((s) => [s.status, Number(s.count) || 0])
    );
    const rows = funnelStageKeys().map((status) => ({
      status,
      name: statusLabels[status] || STATUS_LABELS[status] || status.replace(/_/g, ' '),
      value: byStatus.get(status) || 0,
    }));
    const total = rows.reduce((s, r) => s + r.value, 0);
    return { rows, total };
  }, [data?.statusBreakdown, statusLabels]);

  const activeMission =
    state.missions.find((m) => m.id === activeMissionId) || state.missions[0] || null;

  const exportDiagnostic = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          {
            ...state.diagnosticExport,
            companyScoped: true,
            statusBreakdown: data?.statusBreakdown || [],
            totalLeads: data?.totalLeads ?? 0,
          },
          null,
          2
        )
      );
      toast.success('Diagnostic copied');
    } catch {
      toast.error('Could not copy diagnostic');
    }
  };

  const chartRows = useMemo(() => {
    const stages = new Set(funnelStageKeys());
    return {
      flow: (data?.chartFlow || []).filter((row) => stages.has(row.status)),
      daily: (data?.chartDaily || []).filter((row) => stages.has(row.status)),
    };
  }, [data?.chartFlow, data?.chartDaily]);
  const stageName = useCallback(
    (row) => statusLabels[row.status] || STATUS_LABELS[row.status] || row.status,
    [statusLabels]
  );

  return (
    <div className="pipe-lane page-enter" aria-label="Pipeline desk">
      <section className="pipe-desk" aria-label="Pipeline desk">
        <header className="pipe-desk__head">
          <div>
            <p className="pipe-desk__kicker">Live workspace · company data</p>
            <h2 className="pipe-desk__title">Pipeline by stage</h2>
            <p className="pipe-desk__sub">
              Counts from your company CRM only — health, intake, and stages update with each
              refresh.
            </p>
          </div>
          <button type="button" className="pipe-desk__export" onClick={exportDiagnostic}>
            Export snapshot
          </button>
        </header>

        <div className="pipe-desk__metrics">
          {state.signals.map((sig, i) => (
            <button
              key={sig.id}
              type="button"
              className={`pipe-desk__metric pipe-desk__metric--${sig.tone} pipe-desk__rise`}
              style={{ animationDelay: `${i * 55}ms` }}
              disabled={!sig.action}
              onClick={() => sig.action && navigate(sig.action)}
            >
              <span className="pipe-desk__metric-label">{sig.label}</span>
              <span className="pipe-desk__metric-value">
                {sig.value}
                {sig.unit ? <small>{sig.unit}</small> : null}
              </span>
            </button>
          ))}
        </div>

        <div className="pipe-desk__body">
          <div
            className="pipe-desk__funnel-card pipe-desk__rise"
            style={{ animationDelay: '120ms' }}
          >
            <RefreshVeil />
            <div className="pipe-desk__funnel-head">
              <h3>My pipeline by stage</h3>
              <span className="pipe-desk__funnel-total">{funnel.total} open in funnel</span>
            </div>

            {funnel.total === 0 ? (
              <div className="pipe-desk__empty">
                <EmptyMotionAvatar
                  label="No stage counts yet"
                  hint="Pipeline fills when customers land in stages"
                />
                <Link
                  to="/add-import"
                  className="btn-primary text-sm no-underline mt-3 inline-flex"
                >
                  Add customers
                </Link>
              </div>
            ) : (
              <>
                <GraphSwitcher
                  storageKey={chartKey}
                  title="Pipeline by stage"
                  flow={chartRows.flow}
                  daily={chartRows.daily}
                  days={data?.leadsLast7Days}
                  fromOf={ownerName}
                  toOf={stageName}
                  seriesOf={stageName}
                  sankeyNote="Teammate to current stage"
                  seriesNote="New customers per day, by current stage"
                />
                <ul className="graph-legend">
                  {funnel.rows.map((row) => (
                    <li key={row.status}>
                      <button
                        type="button"
                        onClick={() => navigate(`/leads?status=${row.status}`)}
                        title={`Open ${row.name}`}
                      >
                        {row.name} <strong>{row.value}</strong>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="pipe-desk__side pipe-desk__rise" style={{ animationDelay: '200ms' }}>
            <RefreshVeil />
            <p className="pipe-desk__side-label">Health score</p>
            <HealthGauge score={state.healthScore} label={state.healthLabel} />
            <p className="pipe-desk__side-label">How this score is made</p>
            <MetricBars
              rows={state.scoreParts.map((part) => ({
                label: part.label,
                value: part.points,
                text:
                  part.label === 'Starting score' || part.points < 0
                    ? part.points
                    : `+${part.points}`,
                color:
                  part.label === 'Starting score'
                    ? '#3b82f6'
                    : part.points < 0
                      ? '#ef4444'
                      : '#22c55e',
              }))}
              max={100}
            />

            {state.missions.length > 0 ? (
              <div className="pipe-desk__missions">
                <p className="pipe-desk__side-label">Focus</p>
                <div className="pipe-desk__tabs">
                  {state.missions.slice(0, 3).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`pipe-desk__tab${activeMission?.id === m.id ? ' is-on' : ''}`}
                      onClick={() => setActiveMissionId(m.id)}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>
                {activeMission ? (
                  <div className="pipe-desk__mission">
                    <p className="pipe-desk__mission-sum">{activeMission.summary}</p>
                    {activeMission.chart ? (
                      <>
                        <p className="pipe-desk__chart-title">{activeMission.chart.title}</p>
                        <MetricBars
                          rows={activeMission.chart.rows}
                          max={activeMission.chart.max}
                          unit={activeMission.chart.unit}
                        />
                      </>
                    ) : null}
                    <ul>
                      {activeMission.steps.slice(0, 3).map((step) => (
                        <li key={step.id}>
                          <span>{step.label}</span>
                          <button
                            type="button"
                            className="pipe-desk__go"
                            onClick={() => {
                              if (step.action === 'navigate' && step.to) navigate(step.to);
                              else if (step.action === 'copy' && step.text) {
                                navigator.clipboard.writeText(step.text).then(
                                  () => toast.success('Copied'),
                                  () => toast.error('Copy failed')
                                );
                              } else if (step.text) toast.success(step.text);
                            }}
                          >
                            {step.action === 'copy' ? 'Copy' : 'Go'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="pipe-desk__quick">
              <p className="pipe-desk__side-label">Quick moves</p>
              <Link to="/leads" className="pipe-desk__quick-link">
                Customers
              </Link>
              <Link to="/follow-ups" className="pipe-desk__quick-link">
                Follow-ups
              </Link>
              <Link to="/calls" className="pipe-desk__quick-link">
                Call logs
              </Link>
              <Link to="/add-import" className="pipe-desk__quick-link">
                Import data
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
