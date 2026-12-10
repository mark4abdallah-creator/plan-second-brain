# Development Status

## Expo SDK 58 migration — in progress
- [x] Updated the mobile dependency manifest from Expo SDK 54 / React Native 0.81.5 / React 19.1.0 to Expo SDK 58 / React Native 0.88.0 / React 19.3.0.
- [x] Aligned the Expo-managed packages used by the app with the SDK 58 reference versions.
- [ ] Install the updated dependencies in the development environment and regenerate the package-manager lockfile, if one is used locally.
- [ ] Run `npx expo install --fix`, `npx expo-doctor`, and `npx tsc --noEmit`; resolve all compatibility findings.
- [ ] Verify the app bundles and opens on Android Expo Go SDK 58; verify auth, SQLite chat history, navigation and theme persistence.
- [ ] Confirm the remote-update download failure no longer occurs. SDK alignment alone is not proof that network/tunnel delivery is fixed.

The upgrade preserves the existing application source, Supabase project, backend functions, database schema and user data. No Supabase migrations or Edge Function deployments are part of this SDK upgrade. A development build may be preferable for continued development, but the current validation target is the user's installed Expo Go SDK 58.

# Development Status

## Current milestone — Deadlines, Today overview and structured habits

### Implemented, CI-validated and deployed; Android verification pending
- [x] Extended the existing JSONB item schema with date-only deadlines, deadline type, linked calendar item IDs, shopping priority and optional list budget metadata.
- [x] AI organiser schema and instructions now capture shopping deadline dates and structured daily/weekly habit definitions.
- [x] Shopping deadline writes create a linked all-day Calendar event; subsequent deadline changes update that record instead of intentionally creating another.
- [x] AI shopping completion reconciles the linked Calendar record; manual shopping completion/restoration synchronises its linked Calendar status.
- [x] Calendar entries visually label all-day deadlines separately from appointments.
- [x] Added shared daily/weekly habit progress calculations and logging, including measured daily totals and weekly session counts.
- [x] Added a dedicated Habits screen under My Life, with daily and weekly sections and progress controls.
- [x] AI check actions can log existing habits without completing the habit definition; same-day duplicate check-ins are deduplicated.
- [x] Redesigned Today to show due tasks, seven-day events, shopping list progress, shopping and other deadlines, and daily/weekly habit progress.
- [x] Added automated Deno tests for weekly habit occurrence deduplication and measurable daily habit updates.

### Not yet implemented or verified
- [ ] Verify natural-language shopping deadline interpretation and linked Calendar creation/update/completion on Android.
- [x] Latest GitHub Actions validation passed on commit `8dc68905`: mobile TypeScript validation and Edge Function checks/tests.
- [ ] Add notification permission handling, advance reminder scheduling and user reminder preferences.
- [ ] Add configurable week-start preferences, paused/custom weekday schedules, streaks and monthly habit history/statistics.
- [ ] Add shopping budget editing and currency-aware spend totals.
- [ ] Add recurring task occurrence generation and weekly overview.
- [ ] Add a verified-record AI-generated personal briefing; Today currently labels its factual data summary as non-AI.
- [ ] Test persistence, account isolation, conflict handling and notification-disabled behaviour on Android.
- [x] Deployed `organise` Edge Function version 17 (verify_jwt=false, preserved existing setting) and `approve-action` version 4 (verify_jwt=true) to Supabase project `brgnyckbdjnhjstijzqw`; confirmed both ACTIVE.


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
