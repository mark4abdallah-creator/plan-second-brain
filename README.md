# Plan

**Your personal second brain.**

Plan turns natural language into a structured, connected personal system. You think; Plan remembers, understands and organises.

## Product principles

- Natural capture first: text, voice and images should feel like talking to an assistant.
- Persist before confirming: every success message must correspond to a verified database operation.
- Connected memory: retrieve and update existing records rather than creating duplicates.
- Privacy by design: user-scoped data, backend-only AI credentials, and no passwords in AI context.
- Calm, useful proactivity: surface what matters without creating notification noise.
- Android-first, accessible, fast, and usable offline.

## Stack

- Expo + React Native + TypeScript + Expo Router
- Supabase Auth, PostgreSQL, Row Level Security and Edge Functions
- OpenAI API called only from secure server-side functions
- SQLite for local chat history and offline capture; SecureStore for authentication tokens

## Supabase backend

The mobile app currently targets the existing Plan backend project:

- Project reference: `brgnyckbdjnhjstijzqw`
- Existing data model: `personal_items`, `workspace_records`, `ai_actions` and supporting tables
- AI organiser: existing `organise` Edge Function

Do not apply the repository's original starter migration to this project. The live backend has its own migration history and schema.

## Getting started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. In the Supabase dashboard for project `brgnyckbdjnhjstijzqw`, open Project Settings → API Keys and copy the **publishable** key (starts with `sb_publishable_`) into `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in your local `.env`.
4. Keep `EXPO_PUBLIC_SUPABASE_URL` set to the URL in `.env.example`.
5. Start Expo with `npx expo start`.

Never commit `.env`, a service-role/secret key, database password or OpenAI API key. The OpenAI key belongs only in Supabase Edge Function secrets.

## Project status

The mobile foundation and first AI workflow are in progress. See `DEVELOPMENT_STATUS.md`, `ROADMAP.md` and the architecture documents for implementation details.
