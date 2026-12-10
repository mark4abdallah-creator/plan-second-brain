create extension if not exists pgcrypto;
create type public.life_item_kind as enum ('task','reminder','event','shopping_list','shopping_item','note','idea','project','habit','habit_completion','goal','expense','recommendation','travel');
create type public.life_item_status as enum ('active','completed','archived');
create table public.life_items (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 kind public.life_item_kind not null,
 status public.life_item_status not null default 'active',
 title text not null check (char_length(title) between 1 and 500),
 body text, starts_at timestamptz, due_at timestamptz, timezone text,
 recurrence jsonb, metadata jsonb not null default '{}'::jsonb, source_text text,
 source_message_id uuid, parent_id uuid,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,user_id),
 constraint life_items_parent_same_user foreign key(parent_id,user_id) references public.life_items(id,user_id)
);
create index life_items_user_kind_status_idx on public.life_items(user_id,kind,status);
create index life_items_user_due_idx on public.life_items(user_id,due_at) where due_at is not null;
create index life_items_parent_idx on public.life_items(parent_id) where parent_id is not null;
create table public.conversations (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,user_id)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 conversation_id uuid not null,
 role text not null check(role in ('user','assistant','tool')), content text not null,
 attachments jsonb not null default '[]'::jsonb, created_at timestamptz not null default now(),
 constraint messages_conversation_same_user foreign key(conversation_id,user_id) references public.conversations(id,user_id) on delete cascade
);
create index messages_conversation_created_idx on public.messages(conversation_id,created_at);
create table public.memory_links (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 from_item_id uuid not null,
 to_item_id uuid not null,
 relation text not null, created_at timestamptz not null default now(),
 unique(user_id,from_item_id,to_item_id,relation), check(from_item_id<>to_item_id),
 constraint memory_links_from_same_user foreign key(from_item_id,user_id) references public.life_items(id,user_id) on delete cascade,
 constraint memory_links_to_same_user foreign key(to_item_id,user_id) references public.life_items(id,user_id) on delete cascade
);
alter table public.life_items enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.memory_links enable row level security;
create policy "Users manage own life items" on public.life_items for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own conversations" on public.conversations for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own messages" on public.messages for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "Users manage own memory links" on public.memory_links for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
create trigger life_items_updated_at before update on public.life_items for each row execute function public.set_updated_at();
create trigger conversations_updated_at before update on public.conversations for each row execute function public.set_updated_at();

-- New Supabase projects no longer expose newly created public tables automatically.
-- Grant API privileges only to authenticated users; RLS above enforces per-user ownership.
grant select, insert, update, delete on public.life_items to authenticated;
grant select, insert, update, delete on public.conversations to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.memory_links to authenticated;
