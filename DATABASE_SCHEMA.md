# Database Schema

Migration: supabase/migrations/0001_initial_schema.sql.

- life_items: tasks, reminders, events, lists, ideas, projects, habits, notes, goals, expenses and related records. kind and status are constrained enums; metadata holds validated type-specific fields.
- conversations: user-owned chat threads.
- messages: user-owned conversation messages and attachment metadata.
- memory_links: explicit relations between life items.

Every table has RLS enabled and policies constrain all operations to auth.uid() = user_id.
The initial migration is not yet applied to a live Supabase project. Add migrations for habits, notifications, audit/undo, embeddings and offline sync as those features are implemented.