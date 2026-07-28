# ApplyHQ — product review

Written after auditing the running app, the database and the server logs.

## Who this is for

One person, job hunting, applying through many portals, whose applications are
scattered across an inbox they can't keep straight. They don't want a CRM. They
want to answer four questions quickly:

1. Where have I applied, and what stage is each one at?
2. What is due soon, and what have I let go cold?
3. Is what I'm doing working — are applications turning into interviews?
4. Can I keep this up to date without doing data entry?

Question 4 is the whole product. Everything else is a spreadsheet.

## What the audit found

The evidence, not opinions:

| Finding | Evidence |
| --- | --- |
| The AI parser had never run | Every Gemini call was authenticated with a `?key=` query parameter. AI Studio now issues auth keys (the `AQ.` prefix), which are only accepted in the `x-goog-api-key` header, so every call failed and fell through to the keyword parser |
| 100 of 101 saved rows were junk | `SELECT company, COUNT(*)` → `Unknown` ×100, `email` ×1 |
| Those rows weren't job mail at all | Notes field held subjects like *"You shared some Google Account data with Kickbacks.ai"*, *"add keerti singh"*, *"Only 1 day left! Lock in your Challenge 4 submission"* |
| Outlook could never connect | `AUTH_MICROSOFT_ID` empty → `AADSTS900144: request body must contain client_id` |
| Gmail had stopped working | `invalid_grant` — token expired or revoked, reported to the user as "could not be reached" |
| Zero deadlines, zero interview dates | `deadline IS NOT NULL` → 0, `interviewAt IS NOT NULL` → 0 |

The common thread: **every failure was silent.** The app looked like it was
working. It had 101 applications on screen. None of them were real.

The Gemini one is the sharpest example. A key was present and looked correct,
so any check of the form "is the key set?" passed. The calls were failing on
authentication and the pipeline swallowed it, because `callGemini` returned
`null` both when there was no key and when the API said no. The code now
records whether the AI actually returned anything and says so on the scan.

That is the single most important thing to fix in a product like this, because
the user's trust in the number on the dashboard is the product.

## What I cut

| Cut | Why |
| --- | --- |
| "Personal workspace" dropdown | Toggled a state variable, opened no menu, and means nothing in a single-user app |
| Notification bell's permanent dot | Signalled unread items that did not exist |
| Calendar nav item | Pointed at `/#calendar`; no such section exists anywhere |
| Command palette entries | Closed the dialog without navigating |
| `lib/mock-data.ts` | Vercel/Linear/Notion demo rows rendered instead of real data |
| Fake Outlook provider | Returned five hardcoded emails about Stripe and Dropbox |
| `applications-table.tsx`, `use-application-table.ts`, `import-manager.tsx` | Unreferenced duplicates of live components |

A control that does nothing is worse than a missing one: it teaches the user
that the interface lies.

## What I added, and the reasoning

**Config health surface.** The user cannot fix a problem they can't see. Every
missing credential now states what breaks and how to fix it, on both Import and
Settings. This is the change that would have saved the wasted week.

**Explicit scan instead of auto-scan.** `/import` read 100 messages and fired
up to 200 Gemini calls on *every page load*, including refreshes. Now the page
loads instantly and the user asks for a scan. Cheaper, faster, and it makes
"scan" a deliberate act with a visible result.

**Scan diagnostics.** "0 applications found" used to be indistinguishable from
"nothing was read" and "the AI never ran". It now reads *"Read 100 messages · 4
job-related · 96 not job-related"*. The user can tell the difference between a
quiet week and a broken pipeline.

**Junk cleanup.** 100 unparseable rows aren't just clutter — they make the
dashboard lie. Settings lists them with the original email subject so the user
can confirm they're rubbish before deleting.

**Bulk actions and pagination.** With 101 rows the only way to delete was one
confirmation dialog at a time.

**A real attention count.** The bell now counts deadlines due or overdue and
interviews within a day. It's the one number worth interrupting someone for.

## What to build next, ranked

**1. Follow-up nudges.** The highest-value thing this product can do that a
spreadsheet cannot. "You applied to Stripe 18 days ago and heard nothing" is
the insight a job seeker actually acts on. All the data is already there —
`appliedAt`, `status`, and the `Ghosted` stage exist. This is a query and a
dashboard card.

**2. Stage history.** Right now `status` is a single field that gets
overwritten, so *when* something moved from Applied to Interview is lost. That
history is what makes analytics meaningful — time-to-first-response,
time-to-offer, where candidates stall. Needs an `ApplicationEvent` table, and
the import pipeline should append rather than overwrite when a later email
about the same thread arrives.

**3. Real analytics.** Once history exists: response rate by platform,
interview conversion, median days to hear back. This answers "is what I'm doing
working" — and it's the reason to open the app on a day you didn't apply to
anything.

**4. Thread-aware imports.** Emails about the same application arrive over
weeks. `threadId` is already captured but unused. Matching a rejection to the
application it belongs to, instead of creating a second row, is what makes the
pipeline trustworthy over months.

**5. Background sync.** Once scanning is reliable, a scheduled job beats a
button. Do this *after* the parser is trusted, not before — automating a parser
that produces junk just produces junk faster.

**6. Calendar export.** An `.ics` feed for interviews and deadlines is far more
useful than a calendar view inside the app, and a fraction of the work. People
already live in their own calendar.

## What I would deliberately not build

- **A calendar UI.** Duplicates a tool the user already has. Export instead.
- **Multi-user, teams, sharing.** `AGENTS.md` says single user. Auth exists
  because Gmail requires OAuth, not because anyone needs accounts.
- **A Kanban board.** Looks impressive in a screenshot, worse than a sorted
  table for a hundred items, and the pipeline stages aren't columns people drag
  between — they're set by incoming email.
- **Resume tailoring / AI cover letters.** A different product. It would take
  focus off the one thing this does well.

## The honest state of it

The pipeline is architecturally sound: the provider layer, parser, validation,
deduplication and persistence are all separated and tested. What it has never
had is a working call to Gemini, so it has never been tried at full strength.

Reconnect Google, clear the junk rows, and run a scan. That's the first time
this app will actually have been run as designed.

## A note on diagnosis

Two of the findings above were initially wrong, and both were wrong the same
way: a check that looked conclusive but wasn't.

The first read `.env.local` with a shell loop that silently drops the final
line of a file with no trailing newline — which is where `GEMINI_API_KEY`
happened to sit. The second assumed the `AQ.` key prefix was malformed because
it didn't match the older `AIza` shape, when in fact `AQ.` is the current
format and `AIza` is the one being retired.

Worth recording, because it's the same failure mode as the bugs themselves:
a signal that looks definite, isn't, and nothing forces the check.
