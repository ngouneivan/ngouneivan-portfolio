-- Portfolio dynamique : exécuter dans Supabase > SQL Editor.
-- Script réexécutable : il ne supprime aucune table ni aucune donnée.

create table if not exists public.portfolio_admins (
    user_id uuid primary key references auth.users (id) on delete cascade,
    created_at timestamptz not null default now()
);

alter table public.portfolio_admins enable row level security;

drop policy if exists "Portfolio admins can view their own role" on public.portfolio_admins;
create policy "Portfolio admins can view their own role"
    on public.portfolio_admins
    for select
    to authenticated
    using (user_id = (select auth.uid()));

revoke all on public.portfolio_admins from public, anon, authenticated;
grant select on public.portfolio_admins to authenticated;

create or replace function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.portfolio_admins
        where user_id = (select auth.uid())
    );
$$;

revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to anon, authenticated;

create table if not exists public.portfolio_content (
    id text primary key,
    kind text not null check (kind in ('project', 'script', 'post')),
    title text not null,
    content jsonb not null check (jsonb_typeof(content) = 'object'),
    is_published boolean not null default true,
    sort_order integer not null default 0,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint portfolio_content_kind_id check (id like kind || ':%')
);

create index if not exists portfolio_content_public_order
    on public.portfolio_content (kind, is_published, sort_order);

create or replace function public.set_portfolio_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists portfolio_content_updated_at on public.portfolio_content;
create trigger portfolio_content_updated_at
    before update on public.portfolio_content
    for each row
    execute function public.set_portfolio_updated_at();

alter table public.portfolio_content enable row level security;

drop policy if exists "Anyone can read published portfolio content" on public.portfolio_content;
create policy "Anyone can read published portfolio content"
    on public.portfolio_content
    for select
    to anon, authenticated
    using (is_published or (select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can insert content" on public.portfolio_content;
create policy "Portfolio admins can insert content"
    on public.portfolio_content
    for insert
    to authenticated
    with check ((select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can update content" on public.portfolio_content;
create policy "Portfolio admins can update content"
    on public.portfolio_content
    for update
    to authenticated
    using ((select public.is_portfolio_admin()))
    with check ((select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can delete content" on public.portfolio_content;
create policy "Portfolio admins can delete content"
    on public.portfolio_content
    for delete
    to authenticated
    using ((select public.is_portfolio_admin()));

revoke all on public.portfolio_content from public, anon, authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update, delete on public.portfolio_content to authenticated;

create table if not exists public.contact_messages (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    email text not null,
    message text not null,
    delivery_status text not null default 'queued'
        check (delivery_status in ('queued', 'sent', 'failed', 'stored')),
    read_at timestamptz,
    created_at timestamptz not null default now()
);

alter table public.contact_messages
    drop constraint if exists contact_messages_delivery_status_check;
alter table public.contact_messages
    add constraint contact_messages_delivery_status_check
    check (delivery_status in ('queued', 'sent', 'failed', 'stored'));

create index if not exists contact_messages_created_at
    on public.contact_messages (created_at desc);
alter table public.contact_messages enable row level security;

drop policy if exists "Portfolio admins can read contact messages" on public.contact_messages;
create policy "Portfolio admins can read contact messages"
    on public.contact_messages
    for select
    to authenticated
    using ((select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can update contact messages" on public.contact_messages;
create policy "Portfolio admins can update contact messages"
    on public.contact_messages
    for update
    to authenticated
    using ((select public.is_portfolio_admin()))
    with check ((select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can delete contact messages" on public.contact_messages;
create policy "Portfolio admins can delete contact messages"
    on public.contact_messages
    for delete
    to authenticated
    using ((select public.is_portfolio_admin()));

revoke all on public.contact_messages from public, anon, authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;

create table if not exists public.contact_rate_limits (
    ip_hash text primary key,
    window_started_at timestamptz not null,
    request_count integer not null default 1
);

alter table public.contact_rate_limits enable row level security;
revoke all on public.contact_rate_limits from public, anon, authenticated;

create or replace function public.claim_contact_rate_limit(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
    accepted_count integer;
begin
    delete from public.contact_rate_limits
    where window_started_at < now() - interval '1 day';

    insert into public.contact_rate_limits as current_limit (
        ip_hash,
        window_started_at,
        request_count
    )
    values (p_ip_hash, now(), 1)
    on conflict (ip_hash) do update
        set window_started_at = case
                when current_limit.window_started_at <= now() - interval '1 hour' then now()
                else current_limit.window_started_at
            end,
            request_count = case
                when current_limit.window_started_at <= now() - interval '1 hour' then 1
                else current_limit.request_count + 1
            end
        where current_limit.window_started_at <= now() - interval '1 hour'
            or current_limit.request_count < 5
    returning request_count into accepted_count;

    return accepted_count is not null;
end;
$$;

revoke all on function public.claim_contact_rate_limit(text) from public, anon, authenticated;
grant execute on function public.claim_contact_rate_limit(text) to service_role;

create table if not exists public.it_news (
    article_url text primary key check (article_url like 'https://%'),
    source_id text not null check (source_id in ('cert-fr', 'cisa', 'ubuntu')),
    source_name text not null,
    source_url text not null check (source_url like 'https://%'),
    title text not null check (char_length(title) between 1 and 300),
    summary text not null check (char_length(summary) between 1 and 320),
    category text not null check (category in ('Cybersécurité', 'Systèmes', 'Cloud / IT')),
    published_at timestamptz not null,
    expires_at timestamptz not null,
    created_at timestamptz not null default now(),
    constraint it_news_expiry_after_publish check (expires_at > published_at)
);

create index if not exists it_news_public_published
    on public.it_news (expires_at, published_at desc);

alter table public.it_news enable row level security;

drop policy if exists "Public can read unexpired IT news" on public.it_news;
create policy "Public can read unexpired IT news"
    on public.it_news
    for select
    to anon, authenticated
    using (expires_at > now() and published_at <= now());

revoke all on public.it_news from public, anon, authenticated;
grant select on public.it_news to anon, authenticated;
grant all on public.it_news to service_role;

create table if not exists public.portfolio_page_views (
    view_date date not null default ((now() at time zone 'utc')::date),
    page_path text not null check (page_path in (
        'index.html', 'about.html', 'skills.html', 'projects.html',
        'project.html', 'project-details.html', 'experience.html',
        'scripts.html', 'script-details.html', 'contact.html',
        'actualites.html', 'blog.html', 'blog-post.html', 'cv.html'
    )),
    view_count bigint not null default 1 check (view_count > 0),
    primary key (view_date, page_path)
);

alter table public.portfolio_page_views
    drop constraint if exists portfolio_page_views_page_path_check;
alter table public.portfolio_page_views
    add constraint portfolio_page_views_page_path_check
    check (page_path in (
        'index.html', 'about.html', 'skills.html', 'projects.html',
        'project.html', 'project-details.html', 'experience.html',
        'scripts.html', 'script-details.html', 'contact.html',
        'actualites.html', 'blog.html', 'blog-post.html', 'cv.html'
    ));

alter table public.portfolio_page_views enable row level security;

drop policy if exists "Portfolio admins can read page view totals" on public.portfolio_page_views;
create policy "Portfolio admins can read page view totals"
    on public.portfolio_page_views
    for select
    to authenticated
    using ((select public.is_portfolio_admin()));

revoke all on public.portfolio_page_views from public, anon, authenticated;
grant select on public.portfolio_page_views to authenticated;
grant all on public.portfolio_page_views to service_role;

create or replace function public.record_portfolio_page_view(p_page_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    today_utc date := (now() at time zone 'utc')::date;
begin
    if p_page_path is null or p_page_path not in (
        'index.html', 'about.html', 'skills.html', 'projects.html',
        'project.html', 'project-details.html', 'experience.html',
        'scripts.html', 'script-details.html', 'contact.html',
        'actualites.html', 'blog.html', 'blog-post.html', 'cv.html'
    ) then
        raise exception 'Invalid portfolio page path';
    end if;

    insert into public.portfolio_page_views (view_date, page_path, view_count)
    values (today_utc, p_page_path, 1)
    on conflict (view_date, page_path) do update
        set view_count = public.portfolio_page_views.view_count + 1;

    delete from public.portfolio_page_views
    where view_date < today_utc - 365;
end;
$$;

revoke all on function public.record_portfolio_page_view(text) from public, anon, authenticated;
grant execute on function public.record_portfolio_page_view(text) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'portfolio-media',
    'portfolio-media',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read portfolio images" on storage.objects;
create policy "Public can read portfolio images"
    on storage.objects
    for select
    to public
    using (bucket_id = 'portfolio-media');

drop policy if exists "Portfolio admins can upload images" on storage.objects;
create policy "Portfolio admins can upload images"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can update images" on storage.objects;
create policy "Portfolio admins can update images"
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()))
    with check (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));

drop policy if exists "Portfolio admins can delete images" on storage.objects;
create policy "Portfolio admins can delete images"
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));

-- Résumé de vérification : les six tables attendues doivent apparaître.
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
      'portfolio_admins',
      'portfolio_content',
      'contact_messages',
      'contact_rate_limits',
      'it_news',
      'portfolio_page_views'
  )
order by table_name;

select id, name, public, file_size_limit
from storage.buckets
where id = 'portfolio-media';
