# Plan

**The user's personal second brain.**

Plan turns natural language into a structured, connected personal system. The user thinks; Plan remembers, understands and organises.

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
- SQLite for local/offline capture; SecureStore for sensitive tokens

## Getting started

Run `npm install` then `npx expo start`.

Copy `.env.example` to `.env` and configure the public Supabase URL and anon key before enabling account-backed features. Never put an OpenAI API key in the mobile app.

## Project status

The initial foundation is being built. See `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, and the architecture documents for implementation details.