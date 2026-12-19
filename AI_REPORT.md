# Pex AI report

Verified on 19 Dec 2026. Nothing was pushed. Shared/production database was not migrated.

## Architecture

Pex AI sits inside the existing Express API and React CRM.

- Chat, tools, RAG, call summaries, alerts, daily insights, and shadow scoring live under `backend/src/ai/pex/`.
- The browser talks only to CRM APIs. Provider keys and model IDs stay on the server.
- Tests use the mock provider. Call transcription in tests uses fixture text, not audio.
- New tables are additive. Writes for RAG, call summaries, and the new alert tables run only when `DATABASE_URL` is local (`localhost` or `127.0.0.1`). If a table is missing, live CRM requests skip that feature instead of failing.

Workers start only outside `NODE_ENV=test` and only against a local database:

- RAG index worker
- Call summary worker
- Missed-call escalation, health monitor, and daily insight worker

## Tools

Read tools:

- `search_customers`
- `get_customer`
- `list_followups`
- `dashboard_summary`
- `funnel_summary`
- `source_breakdown`
- `call_stats`
- `list_missed_calls`
- `team_performance`
- `unassigned_leads`
- `best_next_calls`
- `list_templates`
- `search_notes_semantic`
- `get_call_summary`
- `list_team_members`
- `system_status`

Write path:

- `propose_follow_up` creates a proposal only. The follow-up is created after the user confirms.

`system_status` answers whether a workspace problem is open, using stored incidents. One failed health sample does not open an incident.

## Model and effort registry

Public names only:

| Key | Display name |
| --- | --- |
| lite | Pex AI Lite |
| standard | Pex AI |
| pro | Pex AI Pro |

Effort keys: low, medium, high, extra, max. Medium is the default. Pro and Max stay limited to Super Admin and Managers unless Pro access is set to everyone.

## Measured credits

Credit formula: input and output tokens divided by 1000, multiplied by the model rate, rounded up, minimum 1 credit. Default rate is 1 credit per 1000 tokens unless `PEX_CREDIT_RATE_*` is set.

Mock chat in tests reports 120 input tokens and 40 output tokens. At the default rate that is 1 credit.

No live provider call was made in this verification, so no live credit total was measured.

Call summaries stay off by default. The monthly minute cap defaults to 1000. Usage shown in tests started at 0 minutes.

## Permission matrix

| Action | Super Admin | Manager | Sales employee |
| --- | --- | --- | --- |
| Use Pex AI when the AI module is on | Yes | Yes | Yes, own scope |
| Change Pro access | Yes | No | No |
| Turn call summaries on or off | Yes | No | No |
| Read a call transcript | Yes, logged | Yes, logged, company scope | Own calls only |
| See shadow score and why | Yes | No | No |
| Opt in to learned score | Yes, only if it beats the baseline | No | No |
| Missed-call alert | If no owner | If no owner | Assigned owner |
| System problem notice | Yes | Critical problems | No |
| Daily summary | AI companies only | AI companies only | AI companies only, own numbers |
| Pay for the workspace | Yes | No | No |

Tenant isolation stays on `companyId`. A user cannot read another company's alerts, transcripts, or scores.

## Notification rules

Missed call means `callType` or `callStatus` is `MISSED`.

- Alert goes out when the call is saved.
- Recipient is the assigned owner. If there is no owner, Super Admin and Managers are notified.
- A second miss from the same number updates the same open alert and the same notification, with a count.
- If the call is still not returned after 15 minutes, the owner's team leader or manager is notified. If there is no team leader, Managers and Super Admin are notified.
- The alert resolves when a later answered call returns it, or when the user marks it handled.
- Companies without AI get a plain alert. Companies with AI get the same alert labelled Pex AI plus one template next step. No model call is used.
- Unknown-number lead creation was not changed.
- Unreturned misses feed dashboard priorities and the Call desk count.

System problems:

- Health samples run from real local signals: database, Redis when configured, calling status `ERROR`, and repeated webhook `ERROR` rows.
- Three consecutive failures open one incident. One blip does not.
- Open incidents can update. Recovery sends a resolved notice and starts a quiet period.
- Customer text is plain language. The platform email goes to `PLATFORM_ALERT_EMAIL` (default `infopexbit@gmail.com`) and contains company id, signal, severity, and status. It does not include customer names or phone numbers.
- In tests, platform mail is recorded locally and is not sent.

Daily summary:

- AI companies only.
- Default time is 9:00 AM Asia/Kolkata.
- Text is built from real counts: missed calls, follow-ups due, new customers, converted.
- Empty days are skipped.
- One send per user per day.
- Company toggle and the user's Daily summary preference can turn it off.
- Email uses the existing notification email path, and only when the plan already allows email alerts.

Settings toggles added, existing controls unchanged:

- Missed call alerts
- System problem alerts
- Daily summary

## Environment

Server only:

- `AI_PROVIDER`
- `ANTHROPIC_API_KEY`
- `PEX_MODEL_LITE`
- `PEX_MODEL_STANDARD`
- `PEX_MODEL_PRO`
- `PEX_CREDIT_RATE_*`
- `AI_DEFAULT_MONTHLY_CREDITS`
- `PEX_TRANSCRIBE_PROVIDER`
- `PEX_CALL_SUMMARY_MIN_SECONDS`
- `PEX_CALL_SUMMARY_MONTHLY_MINUTES`
- `AI_TRANSCRIPT_RETENTION_DAYS`
- `PLATFORM_ALERT_EMAIL`

Local apply scripts, local databases only:

- `backend/prisma/apply-pex-rag-migration.js`
- `backend/prisma/apply-pex-call-summary-migration.js`
- `backend/prisma/apply-pex-alert-migration.js`

## Evaluation steps

1. `npm run verify`
2. Backend unit and integration tests use the throwaway database `pexbit_crm_test` on `127.0.0.1`.
3. Pex AI golden set checks tool routing and answer language with the mock provider.
4. Call summary tests use fixture transcripts only.
5. Alert tests cover dedupe, return, escalation, toggle, tenant isolation, one health blip, daily insight duplicate skip, and shadow-score fallback.

This run: lint, typecheck, format, deps, static gate, build, unit, integration, e2e, a11y, security, perf, and migrations all passed.

## Limitations

- Shared database was not migrated. Alert, summary, and RAG writes stay local until those additive tables exist there.
- Call recording consent announcement is not configured in this CRM. The Settings card shows a placeholder.
- Hindi transcription language options are prepared, but live audio was not transcribed.
- Learned scoring stays in shadow mode until there are at least 300 closed leads and 50 converted leads, the learned score beats the rule baseline, and the Super Admin opts in.
- Personal attributes are not used as score features.
- Daily summary email depends on the existing plan email setting. Browser push still follows the existing local notification preferences.
- pgvector is not available on the local test Postgres. Note search uses the existing local shortlist path.

## Cost model

- Chat credits: default 1 credit per 1000 input tokens and 1 credit per 1000 output tokens, minimum 1 credit per answer. Workspace default monthly credits remain the existing subscription limit.
- Call summaries: default off. When on, minutes count against `PEX_CALL_SUMMARY_MONTHLY_MINUTES` (default 1000). Short calls under `PEX_CALL_SUMMARY_MIN_SECONDS` (default 20) are skipped.
- Missed-call alerts, system notices, and daily summaries do not call a model.
- Shadow scoring is local arithmetic and does not spend chat credits.

## Manual steps

1. Keep production and shared database migrations off until a separate approval.
2. On a local database only, apply the additive scripts if `prisma db push` is not used.
3. Leave Call summaries off until consent wording is configured.
4. Set `PLATFORM_ALERT_EMAIL` if platform incident mail should go somewhere other than `infopexbit@gmail.com`.
5. Do not set `PEX_TRANSCRIBE_PROVIDER=aws` in tests.

## UAT checklist

- [ ] Super Admin sees Missed call alerts, System problem alerts, and Daily summary in Settings.
- [ ] Existing notification sound, popup, and desktop controls still work.
- [ ] A missed call creates one alert for the owner, with Call and customer link.
- [ ] A second miss from the same number updates the count on that one alert.
- [ ] Returning the call, or marking it handled, clears the open miss.
- [ ] A company without AI gets a plain missed-call alert.
- [ ] A company with AI gets the Pex AI label and the template next step.
- [ ] Dashboard shows All clear, or the open problem label.
- [ ] Asking Pex AI whether a problem is running uses `system_status`.
- [ ] Daily summary arrives once after 9:00 AM Asia/Kolkata for an AI company with activity, and not at all on an empty day.
- [ ] Turning Daily summary off stops that user's summary.
- [ ] Super Admin can see shadow score details. Other roles cannot.
- [ ] Visible lead scores stay the current rule score until opt-in is allowed.
- [ ] Call summaries remain off until the Super Admin turns them on.
- [ ] No provider name appears in the CRM screens.
