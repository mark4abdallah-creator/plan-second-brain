# Roadmap

## 1. Mobile foundation
- [x] Expo + TypeScript app and four-area navigation.
- [x] Supabase Auth and secure session persistence.
- [x] Theme and background customisation.
- [x] Existing live Supabase schema inspected and retained.

## 2. AI organisation
- [x] AI chat connected to the authenticated organiser.
- [x] Validated actions, deduplication and transactional writes.
- [x] Context retrieval for existing saved items and list names.
- [x] Semantic list defaults for common shopping types.
- [x] Restore action supported by the backend.
- [ ] Verify mixed-intent classification, list reuse and duplicate handling end to end.
- [ ] Improve natural-language updates, clarifications and cross-session context.

## 3. Lists and completion
- [x] Dynamic My Life category visibility from database records.
- [x] Named list grouping within category views.
- [x] Active, completed and archived filters.
- [x] Persistent completion and restoration through optimistic database writes.
- [x] Completion timestamps and history.
- [x] Habit occurrence check-ins without completing the underlying habit.
- [ ] Rename, move, merge and archive lists.
- [ ] Item editing and confirmed permanent deletion.
- [ ] Verify universal completion behaviour on Android.

## 4. Core life management
- [x] Today and Calendar read saved records.
- [x] Today task/reminder completion controls.
- [ ] Accurate due-today, overdue, upcoming and habit schedule sections.
- [ ] Recurring task occurrence generation and habit scheduling.
- [ ] Universal search across every status and category.
- [ ] Category-specific project, travel, finance, goal and home workflows.

## 5. Reliability and Android
- [ ] Pass latest mobile TypeScript and Deno CI checks.
- [x] Deno unit tests for shopping destinations, completion history, restoration and habit check-ins.
- [ ] End-to-end tests for mixed messages, list reuse, duplicates and persistence.
- [ ] Android device QA, including offline and retry behaviour.
- [ ] Conversation sync, notifications and device calendar integration.
