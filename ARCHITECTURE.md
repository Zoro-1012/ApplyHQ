# Architecture

## Overview

The application now uses a backend-first import pipeline for Gmail-based job application ingestion.

## Folder structure

- app/ — route handlers and page entrypoints
- features/ — UI components that consume backend services
- lib/auth.ts — authentication helpers
- lib/import/ — import pipeline, shared types, and parser constants
- lib/integrations/gmail/ — Gmail OAuth and Gmail API access
- prisma/ — Prisma schema and migrations

## Data flow

1. The user signs in through the existing OAuth flow.
2. The import page requests a preview from the backend service.
3. The import service reads the user’s Google account tokens.
4. Gmail messages are fetched from the Gmail integration layer.
5. Each message is passed to the Gemini parser adapter.
6. Parsed applications are validated and surfaced in the import preview.
7. Selected applications are persisted to Prisma.
8. The dashboard reads application data from the backend layer.

## Import pipeline

- OAuth: authenticates the user and provides account tokens.
- Gmail: fetches raw messages from the connected mailbox.
- Gemini: classifies emails and extracts structured application data.
- Validation: rejects weak or ambiguous parses.
- Import Preview: presents only validated parsed applications.
- Prisma: persists accepted applications.

## AI pipeline

The parser is isolated in lib/import/ai/gemini.ts. It:

- classifies messages as job-related or non-job-related
- extracts company, role, status, and dates when confidence is high
- uses a conservative heuristic fallback only when needed
- discards weak or ambiguous results

## Future Outlook integration

Outlook support should be added as a second provider implementation behind the same ImportService contract. The UI should continue to call only the service layer, without direct Gmail/Gemini knowledge.

## Database responsibilities

Prisma owns persistence for applications and account tokens. The import service orchestrates the transformation from provider data into Prisma records.

## Module responsibilities

- app/ — request/response boundaries
- features/ — UI rendering and local interaction state
- lib/import/service.ts — single import orchestration entry point
- lib/import/ai/gemini.ts — AI parsing logic
- lib/integrations/gmail/ — provider-specific Gmail access
- prisma/ — persistence and schema
