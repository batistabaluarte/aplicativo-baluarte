-- Aplicativo Batista Baluarte: banco da comunidade compartilhada
-- Rodar uma vez no SQL Editor do projeto Supabase (plano gratuito).
-- Senhas ficam no Supabase Auth, com hash seguro. Nunca em tabela propria.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  congregation text not null default 'Visitante',
  photo_url text,
  birthday_month int check (birthday_month between 1 and 12),
  birthday_day int check (birthday_day between 1 and 31),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('mural','oracao')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists public.prayers (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists public.settings (
  key text primary key,
  value text not null default ''
);

-- Primeira conta criada vira administradora.
create or replace function public.primeiro_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles) then
    new.is_admin := true;
  else
    new.is_admin := false;
  end if;
  return new;
end $$;

drop trigger if exists trg_primeiro_admin on public.profiles;
create trigger trg_primeiro_admin before insert on public.profiles
  for each row execute function public.primeiro_admin();

-- Ninguem promove a si mesmo a administrador depois.
create or replace function public.protege_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.is_admin := old.is_admin;
  return new;
end $$;

drop trigger if exists trg_protege_admin on public.profiles;
create trigger trg_protege_admin before update on public.profiles
  for each row execute function public.protege_admin();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.prayers enable row level security;
alter table public.settings enable row level security;

-- Perfis, mural, oracoes e aniversariantes: so membros logados veem.
drop policy if exists "perfis leitura membros" on public.profiles;
create policy "perfis leitura membros" on public.profiles
  for select to authenticated using (true);
drop policy if exists "perfil proprio criar" on public.profiles;
create policy "perfil proprio criar" on public.profiles
  for insert to authenticated with check (id = auth.uid());
drop policy if exists "perfil proprio editar" on public.profiles;
create policy "perfil proprio editar" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "posts leitura membros" on public.posts;
create policy "posts leitura membros" on public.posts
  for select to authenticated using (true);
drop policy if exists "posts criar proprio" on public.posts;
create policy "posts criar proprio" on public.posts
  for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "posts apagar proprio" on public.posts;
create policy "posts apagar proprio" on public.posts
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists "comentarios leitura membros" on public.comments;
create policy "comentarios leitura membros" on public.comments
  for select to authenticated using (true);
drop policy if exists "comentarios criar proprio" on public.comments;
create policy "comentarios criar proprio" on public.comments
  for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "comentarios apagar proprio" on public.comments;
create policy "comentarios apagar proprio" on public.comments
  for delete to authenticated using (author_id = auth.uid());

drop policy if exists "curtidas leitura membros" on public.likes;
create policy "curtidas leitura membros" on public.likes
  for select to authenticated using (true);
drop policy if exists "curtidas proprias" on public.likes;
create policy "curtidas proprias" on public.likes
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "curtidas apagar proprias" on public.likes;
create policy "curtidas apagar proprias" on public.likes
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "oracoes leitura membros" on public.prayers;
create policy "oracoes leitura membros" on public.prayers
  for select to authenticated using (true);
drop policy if exists "oracoes proprias" on public.prayers;
create policy "oracoes proprias" on public.prayers
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "oracoes apagar proprias" on public.prayers;
create policy "oracoes apagar proprias" on public.prayers
  for delete to authenticated using (user_id = auth.uid());

-- Configuracoes (radio e YouTube): leitura publica, escrita so da conta administradora.
drop policy if exists "config leitura publica" on public.settings;
create policy "config leitura publica" on public.settings
  for select to anon, authenticated using (true);
drop policy if exists "config escrita admin" on public.settings;
create policy "config escrita admin" on public.settings
  for insert to authenticated
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));
drop policy if exists "config editar admin" on public.settings;
create policy "config editar admin" on public.settings
  for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin));

insert into public.settings (key, value) values
  ('youtube_url', 'https://youtube.com/playlist?list=PLZ3iMfsF4f8A-Yo5P7VgdmZjTTzJOPVxk'),
  ('radio_url', '')
on conflict (key) do nothing;
