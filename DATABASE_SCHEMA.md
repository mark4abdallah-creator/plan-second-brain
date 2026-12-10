# Database Schema

## Active backend

The mobile app targets the existing Supabase project `brgnyckbdjnhjstijzqw`. Its schema is already deployed and has an independent migration history. Do not apply the archived starter schema from `docs/archive/0001_initial_schema_draft.sql`.

### Core tables

- `personal_items`: the system of record for a user's saved life information. Each row has `owner_id`, `id`, a validated JSONB `payload`, a monotonically increasing `revision`, generated `category` and `status` columns, `updated_at`, and a generated `search_vector`. The payload contains the typed item fields: id, title, category, status, data, created, updated, favorite and source.
- `ai_actions`: idempotency ledger keyed by `owner_id + source`. Stores the result returned for an AI organisation request so retries do not execute the same action twice.
- `workspace_records`: user-owned versioned key/value records for chat messages and preferences. `kind` is constrained to `message` or `preference`.
- `search_embeddings`: revision-aware vector embeddings linked to the owning personal item.

### Supporting tables

- `collections`, `members`, `invitations` and `collection_items` support explicitly shared collections.
- Views include `calendar_events`, `task_details`, `financial_entries` and `item_relationships`.

### Database functions

- `write_item`: validates and writes a single item with optimistic revision checks.
- `write_workspace_record`: versioned write for a workspace record.
- `apply_actions`: transactional, idempotent application of a batch of validated changes and its AI result.
- `consume_ai_quota`: enforces AI usage limits.
- `memory_nearest`: user-scoped semantic retrieval.
- `accept_invite`: accepts a collection invitation.

## Security

RLS is enabled on user data tables. Personal items, AI action results, workspace records and embeddings are restricted to `auth.uid() = owner_id`. Shared collection policies use membership/role checks. The mobile app uses only the project's publishable key and the signed-in user's session; it must never ship a service-role or secret key.

## Migration policy

The active project already has migrations for its current schema. The original relational `life_items` / `conversations` / `messages` design has been moved to `docs/archive` and is not part of the active migration directory. Any future schema changes must be additive, reviewed against the live schema, and tested before deployment.
