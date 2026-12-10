# Project Architecture

## Runtime
- Expo SDK 54, React Native 0.81, React 19, TypeScript strict mode, Expo Router.
- Feature-oriented code under src/; route composition under app/.
- Supabase is the planned system of record. Mobile clients use only the public anon key with RLS.
- OpenAI calls run only in Supabase Edge Functions; secrets are never shipped in the app.

## Boundaries
- Presentation: route screens and reusable components.
- Theme: semantic light/dark palette and persisted user choice.
- Data: Supabase client, local SQLite repository (next milestone).
- AI: authenticated Edge Function; structured intent analysis before any mutations.
- Persistence: user-owned records enforced by PostgreSQL RLS.

## Key decisions
- A typed life_items table with constrained kind enum supports shared lifecycle/search while keeping relationships explicit.
- Conversation messages are separate from life records.
- Memory links model relationships without embedding the entire database in prompts.
- Passwords are excluded from AI memory and message processing.

## Next architecture steps
1. Add auth/session lifecycle and offline SQLite outbox.
2. Add validated AI tool execution and transactional persistence.
3. Add user-scoped contextual retrieval, then semantic search if justified by corpus size.
4. Add notifications, Android calendar integration, voice and image capture.