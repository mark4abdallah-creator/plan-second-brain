# AI Architecture

## Safety and execution contract
1. Authenticate the caller in the Edge Function.
2. Validate message length, locale and timezone.
3. Retrieve only relevant records owned by the authenticated user.
4. Ask the model for typed candidate actions, not free-form database commands.
5. Validate every proposed operation server-side against an allowlist and schema.
6. Resolve existing records and deduplicate before writes.
7. Ask for clarification or explicit approval when the target, date or impact is ambiguous.
8. Execute mutations transactionally and verify the resulting rows.
9. Confirm only operations that actually succeeded; preserve failed or offline messages as pending.

## Current implementation
supabase/functions/organize authenticates the user and returns structured intent analysis. It deliberately performs no writes and returns persisted: false. This is not yet the complete organiser.

## Next
- Add typed tool definitions and server-side validators.
- Add user-scoped contextual retrieval before classification.
- Implement create/update/complete operations with deduplication and audit records.
- Add undo for reversible actions and explicit confirmation for destructive changes.
- Exclude credentials and password contents from prompts, logs and memory.