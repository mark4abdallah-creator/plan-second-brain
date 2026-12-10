# Development Status

## Milestone 1 — Foundation (in progress)
- [x] New repository verified; no prior app code imported.
- [x] Expo Router + TypeScript project scaffold.
- [x] Four primary navigation areas: Today, AI Chat, Calendar, My Life.
- [x] Semantic light/dark theme with persisted mode selection.
- [x] Initial Supabase schema with user-scoped RLS policies.
- [x] Authenticated Edge Function for structured intent analysis (no writes yet).
- [ ] Install dependencies and run TypeScript / Expo validation.
- [ ] Configure Supabase project and apply migration.
- [ ] Add authentication screens and secure session persistence.
- [x] Add SQLite storage for durable local chat drafts (device-only; no cloud sync).

## Current limitations
- Chat messages persist in SQLite on the device and are clearly labelled as not synced.
- No AI result is claimed as persisted; the Edge Function is not connected to the app yet.
- Calendar is a month view shell; no event persistence.
- Life categories are navigation shells; no CRUD yet.
- Voice, image, reminders, notifications, device calendar and offline sync are not implemented.

## Quality gate
Before marking a feature complete: run typecheck, run on Android emulator/device, verify persistence and failure cases, and document results. No device build has been run from this environment.