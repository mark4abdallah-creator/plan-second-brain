# Development Status

## Current milestone — AI organisation and manageable saved items

### Implemented
- [x] Expo Router + TypeScript mobile application with Today, AI Chat, Calendar and My Life.
- [x] Supabase authentication and account-scoped data access.
- [x] AI chat connected to the authenticated `organise` Edge Function.
- [x] AI processing consent and on-device chat history.
- [x] Existing `personal_items` JSONB model retained; no replacement schema or destructive migration.
- [x] AI organiser receives existing active/completed list context and is instructed to reuse meaningful lists.
- [x] Shopping defaults distinguish Groceries, Clothing and Sports, Electronics, Gifts and Home & Household.
- [x] My Life category visibility is calculated from live item counts instead of showing every empty category.
- [x] Category screens support Active, Completed and Archived views.
- [x] Category screens group records by their saved list name.
- [x] Item completion and restoration use the existing optimistic `write_item` database function.
- [x] Completion timestamps and completion history are stored in the item payload.
- [x] Habit check-ins are stored as dated occurrences while the habit itself remains active.
- [x] Today shows dated tasks/reminders due by the current day and events dated today, with task completion controls.
- [x] Background and theme customisation retained.
- [x] Organise and approve-action Edge Functions deployed with the updated item schema and restore action.

### Not yet verified
- [x] Run mobile TypeScript validation successfully on the latest application commit (GitHub Actions).
- [x] Run Deno validation successfully on the latest Edge Function sources.
- [ ] Test the mixed shopping example on Android and verify all items are saved into the intended lists.
- [ ] Verify list reuse and duplicate prevention across separate chat turns.
- [ ] Verify completion, restoration, history timestamps and persistence after app restart on Android.
- [ ] Verify habit check-ins across dates and time zones.
- [x] Add automated Deno tests for purchase list defaults, shopping completion/restoration and habit occurrence completion.
- [ ] Verify account isolation and RLS for all item status changes.

## Existing backend and data safety

The mobile app targets the existing Supabase project `brgnyckbdjnhjstijzqw`. Its live schema already contains `personal_items`, `ai_actions`, workspace records and transactional write functions. Existing records are preserved. No new list table or destructive migration has been introduced; named lists and subgroups use the existing `data.list` and `data.group` fields.

The original starter schema is archived and must not be applied to the live project.

## Remaining work

- Add list rename, move, merge and archive management.
- Add item editing and confirmed permanent deletion.
- Add universal search across active, completed and archived records.
- Improve Today with separate overdue, due-today, upcoming and scheduled-habit sections.
- Implement recurring task occurrence generation and scheduled habit rules.
- Add richer travel/project/goal relationships and category-specific workflows.
- Add full end-to-end automated tests and Android device QA.
- Add cloud conversation sync and offline reconciliation.

## Quality gate

A deployed function or committed screen is not proof of end-to-end correctness. Do not mark the remaining test scenarios complete until CI and Android persistence, ownership, failure and retry cases pass.
