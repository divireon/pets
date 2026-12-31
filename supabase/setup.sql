-- Pets: storage and rules. Lives beside Gym Log's tables but shares nothing with them.
-- Nobody can reach the tables directly. The nanny's link opens pets_list and pets_set only; everything else needs the owner's sign-in.
create table public.pets_config (
  id boolean primary key default true check (id),
  owner uuid not null references auth.users (id),
  nanny_key text default encode(extensions.gen_random_bytes(18), 'hex'),
  push_secret text not null default encode(extensions.gen_random_bytes(32), 'hex'),
  vapid jsonb,
  tz text not null default 'America/Phoenix',
  remind boolean not null default true,
  remind_hour smallint not null default 20 check (remind_hour between 0 and 23),
  reminded_on date
);
create table public.pets_checks (
  day date not null,
  item text not null check (item in ('fish-food','hamster-food','hamster-water','dogcat-food','dogcat-water')),
  at timestamptz not null,
  primary key (day, item)
);
create table public.pets_subs (
  endpoint text primary key check (length(endpoint) < 1000 and endpoint ~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/'),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  created_at timestamptz not null default now()
);
alter table public.pets_config enable row level security;
alter table public.pets_checks enable row level security;
alter table public.pets_subs enable row level security;
revoke all on public.pets_config, public.pets_checks, public.pets_subs from public, anon, authenticated;
insert into public.pets_config (owner) select id from auth.users order by created_at limit 1;

create or replace function private.pets_push(title text, body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.pets_subs) then return; end if;
  perform net.http_post(
    url := 'https://tvvwqyplnhorvthrpelc.supabase.co/functions/v1/pets-push',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-pets-secret', (select push_secret from public.pets_config)),
    body := jsonb_build_object('title', title, 'body', body),
    timeout_milliseconds := 20000);
end $$;

create or replace function private.pets_label(item text) returns text language sql immutable set search_path = '' as $$
  select case item when 'fish-food' then 'Fish fed' when 'hamster-food' then 'Coco fed' when 'hamster-water' then 'Coco has water'
    when 'dogcat-food' then 'Odie and Garfield fed' when 'dogcat-water' then 'Odie and Garfield have water' end $$;

-- Coco eats every other day: the day after a feeding is a day off, unless the food was given anyway. Same rule as resting() in shared.js.
create or replace function private.pets_off(d date) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pets_checks where day = d - 1 and item = 'hamster-food')
     and not exists (select 1 from public.pets_checks where day = d and item = 'hamster-food') $$;
revoke all on function private.pets_off(date) from public, anon, authenticated;

-- an alert whenever a check really changes
create or replace function private.pets_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c public.pets_config; n int; d date; late text;
begin
  if current_setting('pets.quiet', true) = 'on' then return null; end if; -- the owner's own checks
  select * into c from public.pets_config;
  d := coalesce(new.day, old.day);
  select 5 - count(*) - private.pets_off(d)::int into n from public.pets_checks where day = d;
  late := case when d = (now() at time zone c.tz)::date then '' else to_char(d, 'FMDay') || ', ' end;
  if tg_op = 'INSERT' then
    perform private.pets_push(private.pets_label(new.item), late || to_char(new.at at time zone c.tz, 'FMHH12:MI AM') || '. ' ||
      case when n = 0 then 'Everything is done.' else n || ' left.' end);
  else
    perform private.pets_push('Unchecked: ' || private.pets_label(old.item), late || n || ' left.');
  end if;
  return null;
end $$;
create trigger pets_changed after insert or delete on public.pets_checks for each row execute function private.pets_changed();

create or replace function private.pets_remind() returns void
language plpgsql security definer set search_path = '' as $$
declare c public.pets_config; t date; todo text; n int;
begin
  select * into c from public.pets_config;
  t := (now() at time zone c.tz)::date;
  if not c.remind or c.reminded_on = t or extract(hour from now() at time zone c.tz) <> c.remind_hour then return; end if;
  select count(*), string_agg(x.say, ', ' order by x.o) into n, todo
    from (values (1,'fish-food','fish food'),(2,'hamster-food','Coco’s food'),(3,'hamster-water','Coco’s water'),(4,'dogcat-food','Odie and Garfield’s food'),(5,'dogcat-water','Odie and Garfield’s water')) x(o, item, say)
   where not exists (select 1 from public.pets_checks k where k.day = t and k.item = x.item)
     and not (x.item = 'hamster-food' and private.pets_off(t));
  if n = 0 then return; end if;
  perform private.pets_push(n || case when n = 1 then ' thing' else ' things' end || ' not checked off yet', upper(left(todo, 1)) || substr(todo, 2) || '.');
  update public.pets_config set reminded_on = t where id;
end $$;
revoke all on function private.pets_push(text, text), private.pets_label(text), private.pets_changed(), private.pets_remind() from public, anon, authenticated;
select cron.schedule('pets-remind', '*/10 * * * *', 'select private.pets_remind()');

-- ---------- the nanny's link ----------
create or replace function public.pets_list(k text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.pets_config; t date;
begin
  select * into c from public.pets_config where nanny_key = k;
  if not found then raise exception 'link' using errcode = '28000'; end if;
  t := (now() at time zone c.tz)::date;
  return jsonb_build_object('tz', c.tz, 'day', t, 'last', (select max(day) from public.pets_checks where item = 'hamster-food' and day < t), 'checks',
    (select coalesce(jsonb_object_agg(item, floor(extract(epoch from at) * 1000)), '{}') from public.pets_checks where day = t));
end $$;

create or replace function public.pets_set(k text, item text, day date, done boolean, at_ms bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.pets_config; t date;
begin
  select * into c from public.pets_config where nanny_key = k;
  if not found then raise exception 'link' using errcode = '28000'; end if;
  t := (now() at time zone c.tz)::date;
  -- checks made without internet may arrive late, but not from the future or from long ago
  if day is null or day > t or day < t - 3 then raise exception 'day' using errcode = '22023'; end if;
  if done then insert into public.pets_checks values (pets_set.day, pets_set.item, least(to_timestamp(at_ms / 1000.0), now())) on conflict do nothing;
  else delete from public.pets_checks p where p.day = pets_set.day and p.item = pets_set.item; end if;
end $$;

-- ---------- the owner ----------
create or replace function private.pets_owner() returns void language plpgsql stable security definer set search_path = '' as $$
begin if auth.uid() is null or not exists (select 1 from public.pets_config where owner = auth.uid()) then raise exception 'owner' using errcode = '28000'; end if; end $$;
revoke all on function private.pets_owner() from public, anon, authenticated;

create or replace function public.pets_dad() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.pets_owner();
  return (select jsonb_build_object('tz', tz, 'day', (now() at time zone tz)::date, 'remind', remind, 'hour', remind_hour, 'key', nanny_key, 'push', vapid ->> 'publicKey',
    'checks', (select coalesce(jsonb_agg(jsonb_build_array(day, item, floor(extract(epoch from at) * 1000))), '[]') from public.pets_checks where day > current_date - 400)) from public.pets_config);
end $$;
create or replace function public.pets_dad_remind(is_on boolean, at_hour int) returns void language plpgsql security definer set search_path = '' as $$
begin perform private.pets_owner(); update public.pets_config set remind = is_on, remind_hour = at_hour, reminded_on = case when at_hour <> remind_hour then null else reminded_on end where id; end $$;
create or replace function public.pets_dad_newlink() returns text language plpgsql security definer set search_path = '' as $$
declare k text; begin perform private.pets_owner(); update public.pets_config set nanny_key = encode(extensions.gen_random_bytes(18), 'hex') where id returning nanny_key into k; return k; end $$;
-- null = nobody but the owner has access
create or replace function public.pets_dad_revoke() returns void language plpgsql security definer set search_path = '' as $$
begin perform private.pets_owner(); update public.pets_config set nanny_key = null where id; end $$;
-- the owner's own checks: no alert, and past days can be filled in
create or replace function public.pets_dad_set(item text, day date, done boolean, at_ms bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare t date;
begin
  perform private.pets_owner();
  select (now() at time zone tz)::date into t from public.pets_config;
  if day is null or day > t or day < t - 400 then raise exception 'day' using errcode = '22023'; end if;
  perform set_config('pets.quiet', 'on', true);
  -- a past day filled in later keeps the real time it was filled in; the page shows that as "Done"
  if done then insert into public.pets_checks values (pets_dad_set.day, pets_dad_set.item, case when pets_dad_set.day = t then least(to_timestamp(at_ms / 1000.0), now()) else now() end) on conflict do nothing;
  else delete from public.pets_checks p where p.day = pets_dad_set.day and p.item = pets_dad_set.item; end if;
  perform set_config('pets.quiet', '', true);
end $$;
create or replace function public.pets_dad_alerts(endpoint text, p256dh text, auth text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.pets_owner();
  if p256dh is null then delete from public.pets_subs s where s.endpoint = pets_dad_alerts.endpoint;
  else insert into public.pets_subs values (pets_dad_alerts.endpoint, pets_dad_alerts.p256dh, pets_dad_alerts.auth)
    on conflict on constraint pets_subs_pkey do update set p256dh = excluded.p256dh, auth = excluded.auth; end if;
end $$;
create or replace function public.pets_dad_test() returns void language plpgsql security definer set search_path = '' as $$
begin perform private.pets_owner(); perform private.pets_push('Alerts are on', 'Alerts from Pets will show up here.'); end $$;

revoke all on function public.pets_list(text), public.pets_set(text, text, date, boolean, bigint), public.pets_dad(), public.pets_dad_remind(boolean, int), public.pets_dad_newlink(), public.pets_dad_revoke(), public.pets_dad_set(text, date, boolean, bigint), public.pets_dad_alerts(text, text, text), public.pets_dad_test() from public, anon, authenticated;
grant execute on function public.pets_list(text), public.pets_set(text, text, date, boolean, bigint) to anon, authenticated;
grant execute on function public.pets_dad(), public.pets_dad_remind(boolean, int), public.pets_dad_newlink(), public.pets_dad_revoke(), public.pets_dad_set(text, date, boolean, bigint), public.pets_dad_alerts(text, text, text), public.pets_dad_test() to authenticated;
