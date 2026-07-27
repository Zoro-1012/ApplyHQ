# ApplyHQ - AI Agent Instructions

## Project Overview

ApplyHQ is an AI-powered personal Job Application Operating System.

The objective is to centralize job applications from multiple platforms into one dashboard.

Supported Platforms

- LinkedIn
- Internshala
- Superset
- Workday
- Naukri
- Indeed
- Unstop
- Gmail
- Outlook

The application is currently SINGLE USER ONLY.

Do NOT build authentication unless explicitly requested.

---

## Tech Stack

Framework:
- Next.js 15 (App Router)

Language:
- TypeScript

Styling:
- Tailwind CSS
- shadcn/ui

Database:
- Prisma
- SQLite (Development)

Future Database:
- PostgreSQL

Hosting:
- Vercel

AI:
- Gemini 2.5 Flash

Calendar:
- Google Calendar API

Email Providers:
- Gmail API
- Microsoft Graph API

Icons:
- Lucide React

Animation:
- Framer Motion

State Management:
- Zustand

Data Fetching:
- TanStack Query

---

## Coding Rules

Always

✓ TypeScript

✓ Functional Components

✓ Server Components where possible

✓ Feature Based Folder Structure

✓ Reusable Components

✓ Strict Typing

✓ Mobile First

✓ Dark Theme

Never

✗ JavaScript

✗ Inline Styles

✗ Duplicate Components

✗ Hardcoded Colors

✗ any Type

---

## UI Inspiration

Linear

Vercel

GitHub

Notion

The UI should feel professional and minimal.

---

## Color Palette

Background:
#09090B

Card:
#18181B

Border:
#27272A

Primary:
#3B82F6

Success:
#22C55E

Warning:
#F59E0B

Danger:
#EF4444

---

## Development Workflow

One feature

↓

One commit

↓

One PR

Do NOT generate multiple unrelated features.

---

## Folder Structure

Follow feature based architecture.

Never create random folders.

---

## AI Behaviour

When implementing a feature:

1. Read relevant docs
2. Reuse existing components
3. Keep components small
4. Avoid unnecessary dependencies
5. Optimize performance
6. Explain decisions