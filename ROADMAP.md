# Roadmap

## 1. Foundation and mobile shell
- [x] New Expo + TypeScript project and four-area navigation.
- [x] System/light/dark theme and selectable background colours.
- [x] Inspect and align with the existing Supabase backend; avoid applying an incompatible schema.
- [x] Supabase Auth provider, email sign-in and account creation screens.
- [x] SecureStore-backed authentication sessions.
- [x] Account-partitioned SQLite chat history.
- [x] My Life category navigation and initial category list views.
- [ ] Configure the local publishable key and validate on Android.

## 2. AI brain
- [x] Connect chat to the deployed authenticated organiser Edge Function.
- [x] Typed action schemas, server-side validation and user-scoped contextual retrieval in the backend.
- [x] Backend deduplication, optimistic revisions and idempotent transactional writes.
- [x] Explicit AI processing consent in the mobile chat.
- [ ] Proposal review and approval flow.
- [ ] Clarification turns and follow-up context in the mobile app.
- [ ] Conversation sync across devices.
- [ ] End-to-end tests for retries, duplicates, ambiguity and failed persistence.

## 3. Core organisation
- [x] Read saved items in Today and Calendar.
- [x] Browse saved items by category.
- [ ] Create/edit/complete/archive/delete item interactions.
- [ ] Recurring tasks, reminders and schedules.
- [ ] Shopping lists and checkable shopping items.
- [ ] Notes, ideas, projects and explicit links.
- [ ] Habits, schedules, completions and streaks.
- [ ] Goals, expenses, travel and recommendations.

## 4. Product experience
- [x] Initial Today dashboard and Calendar month view.
- [x] My Life category views.
- [x] Theme and background customisation.
- [ ] Universal search and filters.
- [ ] Interactive AI action cards, edit and undo.
- [ ] Export and account deletion UI.
- [ ] Briefings and planning proposals with user controls.

## 5. Android capabilities
- [ ] Voice capture and transcription.
- [ ] Image and document understanding.
- [ ] Notifications and Android calendar integration.
- [ ] Offline outbox and background sync.
- [ ] Accessibility, performance and real-device QA.
