# Architecture

## Overview

A backend-first import pipeline turns mail from Gmail and Outlook into tracked
job applications. The UI only ever talks to the service layer; it has no
knowledge of Gmail, Graph or Gemini.

## Folder structure

Split by runtime, so it is obvious which code may touch the database or hold
secrets.

```
app/                        Next.js routes only, kept thin
src/
  server/                   never reaches the browser
    auth/                   NextAuth config and guards
    config/health.ts        what is and isn't configured
    db/                     Prisma client
    import/                 pipeline, parser, validation, cleanup
      ai/gemini.ts          AI parsing
    integrations/gmail/     Gmail OAuth and API access
    integrations/outlook/   Microsoft Graph access and token refresh
    dashboard/              aggregation queries
  client/                   browser components
    components/             shared UI
    features/               feature UI
  shared/                   safe on both sides
    application-schema.ts   enums and form validation
    dates.ts                date parsing
    reminders.ts            deadline and urgency logic
    status-styles.ts        one status palette
    import-types.ts         pipeline contracts
prisma/                     schema and migrations
tests/                      unit tests
```

Path aliases: `@server/*`, `@client/*`, `@shared/*`, and `@/*` for the root.

## Data flow

1. The user signs in through OAuth.
2. The import page asks the service for connection state only. No mailbox is
   read on page load.
3. The user starts a scan.
4. The service reads the stored account tokens for each provider.
5. Messages are fetched from Gmail and Graph in parallel.
6. Each message goes to the Gemini parser adapter, at most
   `PARSER_CONCURRENCY` at a time.
7. Parsed values are normalised onto the app's enums and validated.
8. Already-imported emails are filtered out.
9. The preview shows what remains, with counts of what was read, matched and
   rejected; the user selects and saves.
10. Accepted applications are persisted through Prisma.
11. The dashboard aggregates those rows into stats, deadlines and interviews.

## Failure states

Every provider reports one of: `not-configured` (credentials missing from the
environment), `not-connected`, `reauth-required` (the grant expired or was
revoked — Google answers `invalid_grant`), `permission-required` (signed in
without the mail scope), `idle` (ready to scan), `connected` (scanned), or
`error`.

These are distinguished because the remedy differs each time, and because all
of them previously collapsed into one unhelpful message. `src/server/config/health.ts`
reports missing credentials before a connection is even attempted, so the app
never offers a sign-in that would fail at the provider.

## Import pipeline

- **OAuth** authenticates the user and supplies account tokens.
- **Providers** fetch raw messages. Gmail uses googleapis; Outlook uses Graph
  over fetch and refreshes its own tokens, since nothing does that for it.
- **Gemini** classifies each message and extracts structured fields.
- **Normalisation** maps parser output onto the schema enums.
- **Validation** rejects weak parses and coerces untrusted client payloads.
- **Deduplication** skips emails already imported, across both providers.
- **Prisma** persists what the user accepts.

Each provider reports its own status, so a working Gmail connection is never
hidden by a missing Outlook one.

## AI pipeline

The parser lives in `lib/import/ai/gemini.ts`. It:

- classifies messages as job-related or not
- extracts company, role, status and dates when confident
- retries once with a simplified prompt
- falls back to a conservative heuristic only when both attempts fail
- discards weak or ambiguous results rather than guessing

Parsing is capped at `PARSER_CONCURRENCY` simultaneous calls to stay inside
rate limits.

### Dates

`lib/import/dates.ts` owns all date handling. Applied date, deadline and
interview date each resolve from their own keyword context, so they no longer
collapse onto whichever date appeared first in the email. Anything
unparseable becomes `null` rather than an Invalid Date, which cannot reach
Prisma.

## Database responsibilities

Prisma owns persistence for applications and account tokens. `Application`
records `sourceEmailId` and `sourceProvider` for imported rows; a unique index
on `(userId, sourceEmailId)` enforces deduplication, and repeated nulls let
manually added rows coexist.

## Module responsibilities

- `app/` — request and response boundaries
- `features/` — rendering and local interaction state
- `lib/import/service.ts` — the single import orchestration entry point
- `lib/import/ai/gemini.ts` — AI parsing
- `lib/import/normalize.ts` — parser output to app enums
- `lib/import/schema.ts` — validation of untrusted payloads
- `lib/integrations/*` — provider-specific access
- `lib/dashboard/queries.ts` — read models for the dashboard
- `prisma/` — persistence and schema

## Adding a provider

Implement fetching under `lib/integrations/<provider>/`, return the shared
message shape, and add a preview method to `ImportService`. The UI needs no
changes: it renders whatever providers the service reports.
