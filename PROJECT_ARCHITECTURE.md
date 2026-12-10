# Project Architecture

## Runtime

- Expo SDK 54, React Native 0.81, React 19, TypeScript strict mode and Expo Router.
- Android-first application with four primary areas: Today, AI Chat, Calendar and My Life.
- Supabase Auth, PostgreSQL, Row Level Security and Edge Functions provide the account-backed system of record.
- OpenAI is called only from the secure server-side `organise` Edge Function.
- SQLite stores local chat history; Expo SecureStore stores authentication sessions.
- AsyncStorage stores non-sensitive presentation preferences and the user's per-account AI processing consent.

## Boundaries

- Presentation: route screens and reusable components under `app/` and `src/components/`.
- Authentication: `src/auth/AuthProvider.tsx` owns the Supabase session lifecycle.
- Theme: semantic light/dark/system palette and persisted background colour choice.
- Data: `src/lib/items.ts` queries user-owned `personal_items`; `src/lib/localStore.ts` stores account-partitioned local chat messages.
- AI: `src/lib/planAI.ts` invokes the deployed `organise` Edge Function.
- Backend: `supabase/functions/organise` and `supabase/functions/_shared` contain the deployed organiser source.
- Persistence: PostgreSQL RLS and authenticated RPCs enforce ownership, revisions and idempotency.

## Active data model

The live backend uses `personal_items`, `ai_actions`, `workspace_records` and `search_embeddings`, plus supporting collection tables and read-only views. The app must use this existing schema. Do not apply the archived initial `life_items` / `conversations` / `messages` draft.

## Key decisions

- A single typed personal-item model supports tasks, reminders, events, shopping, notes, ideas, projects, habits, goals, finance and other life categories.
- The organiser retrieves only a small, user-scoped context rather than sending the entire database to the model.
- User-facing chat history is local-only in the current mobile milestone; cloud message sync is a separate upcoming milestone.
- AI credentials remain server-side. Auth tokens are held in SecureStore.
- Passwords and authentication codes are not a supported content category.

## Next architecture steps

1. Add server-backed proposal approval, edit, archive, undo and verification flows.
2. Sync conversation history across devices using the versioned workspace records.
3. Add universal search and richer item detail/edit experiences.
4. Add offline outbox/reconciliation, notifications and Android calendar integration.
5. Add voice and image capture with explicit permissions and processing consent.
