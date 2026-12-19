# Pex AI future options

This note records options that were reviewed and not built.

## Not in this release

- Live call listening or real-time agent assist during a call.
- Automatic creation of follow-ups, leads, or status changes from a call summary. Suggestions stay proposals until a person confirms.
- Replacing the rule-based lead score for everyone. A learned score stays in shadow mode until a company has enough closed history, the learned score beats the current baseline, and the Super Admin opts in.
- Customer-facing chat, WhatsApp replies, or outbound calling by Pex AI.
- Training on names, phone numbers, city, gender, or other personal attributes.
- Sending call audio or transcripts to a provider while Call summaries is off.
- Cross-company learning. Any later model stays inside one workspace.

## Possible later work

- A consent announcement before recording, once the calling setup actually plays one.
- Hindi post-call summaries from the transcription provider, only after that language is confirmed for the summary product in use.
- Showing the learned score on the dashboard after the Super Admin opt-in, with the same "Why this score" explanation.
- Per-user quiet hours for daily summaries, stored with the existing notification preferences.

## Decision

Keep the current CRM behavior. Add only the items above after a separate go-ahead, local verification, and no change to login, billing, or tenant isolation.
