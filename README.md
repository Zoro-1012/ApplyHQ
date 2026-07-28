# ApplyHQ

One dashboard. Every application. No more spreadsheets.

ApplyHQ reads the mailbox you apply from, works out which messages are job
related, and turns them into a tracked pipeline — where you applied, what stage
you're at, which assessments are due, and which interviews are coming up.

## How it works

1. You sign in with Google or Microsoft.
2. ApplyHQ reads your mail (read-only — it never sends anything).
3. Gemini classifies each message and extracts company, role, stage and dates.
4. Weak or ambiguous parses are discarded rather than guessed at.
5. You review the results and save the ones you want.
6. The dashboard tracks stages, deadlines and interviews from there.

## Stack

Next.js 16 (App Router) · TypeScript · Prisma · SQLite · Tailwind v4 ·
shadcn/base-ui · Auth.js v5 · Gemini · Gmail API · Microsoft Graph

## Getting started

```bash
npm install          # also runs prisma generate
cp .env.example .env # then fill in the values below
npx prisma migrate deploy
npm run dev
```

Open http://localhost:3000.

### Environment

| Variable | Where it comes from |
| --- | --- |
| `DATABASE_URL` | `file:./dev.db` for local development |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google Cloud Console → Credentials → OAuth client |
| `AUTH_MICROSOFT_ID` / `AUTH_MICROSOFT_SECRET` | Azure Portal → App registrations |
| `AUTH_MICROSOFT_TENANT_ID` | `common` unless you are targeting one tenant |
| `GEMINI_API_KEY` | https://aistudio.google.com/apikey |

Google needs the Gmail API enabled and the `gmail.readonly` scope on the
consent screen. Microsoft needs the `Mail.Read` and `offline_access` delegated
permissions.

Without `GEMINI_API_KEY` the pipeline still runs: it falls back to the
heuristic parser, which is more conservative and finds less.

**Never commit `.env`.** `prisma/dev.db` is also ignored — it holds live OAuth
tokens.

## Commands

```bash
npm run dev         # development server
npm run build       # production build
npm test            # unit tests for the parsing, validation and reminder logic
npm run lint        # eslint
npm run scan:debug  # dry-run a real mailbox scan and explain every decision
npm run auth:reset  # forget a provider link so the next sign-in reconnects cleanly
npm run models:list # show which Gemini models this API key can use
```

### Gemini quota

The free tier allows only a few requests per minute. A scan keeps inside it by:

- discarding job alerts, newsletters and network notifications **before** any
  API call — most of a typical inbox never reaches Gemini
- parsing `PARSER_CONCURRENCY` emails at a time (default 2)
- retrying a rate limit with backoff, then stopping for the rest of the run
  rather than firing doomed requests

If a scan reports the quota is spent, wait for the limit to reset or enable
billing on the key's Google Cloud project.

### Diagnosing a scan

`npm run scan:debug` reads real mail, runs the real parser and **writes nothing
to the database**. It prints, per email, whether an application was found and —
when it wasn't — why.

```bash
npm run scan:debug                    # 50 job-related messages
npm run scan:debug -- --limit=100     # go deeper
npm run scan:debug -- --limit=50 --all  # ignore the job filter, scan recent mail
```

It writes `scan-report.md` (git-ignored) with a row per message. Use it to tell
apart the two reasons a scan finds little: the parser missed something, or the
mail genuinely never contained a company and role.

## Layout

```
app/        route handlers and page entrypoints
features/   UI grouped by feature
lib/        import pipeline, integrations, schema, dashboard queries
prisma/     schema and migrations
tests/      unit tests
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how the import pipeline fits
together.
