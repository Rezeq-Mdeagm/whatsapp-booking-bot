create extension if not exists btree_gist;
create table wa_businesses(
  id bigint generated always as identity primary key,
  phone_number_id text not null unique,         -- from Meta: WhatsApp > API Setup
  owner_phone text,                             -- digits only, e.g. 972501234567
  name jsonb not null, address jsonb not null,  -- {"he":"","ar":"","en":"","ru":""}
  services jsonb not null,                      -- [{"name":{...},"price":120,"minutes":45}]
  opens int not null default 540 check(opens between 0 and 1439),  -- minutes after midnight
  closes int not null default 1140 check(closes <= 1440),
  closed_days int[] not null default '{6}',     -- 0 = Sunday, 6 = Saturday
  default_lang text not null default 'he' check(default_lang in('he','ar','en','ru')),
  timezone text not null default 'Asia/Jerusalem',
  check(closes > opens));
create table wa_chats(
  business_id bigint not null references wa_businesses on delete cascade,
  phone text not null, name text, lang text not null,
  needs_human boolean not null default false,
  primary key(business_id, phone));
create table wa_bookings(
  id bigint generated always as identity primary key,
  business_id bigint not null references wa_businesses on delete cascade,
  phone text not null, name text not null, service text not null,
  day date not null, start_min int not null, end_min int not null check(end_min > start_min),
  status text not null default 'booked' check(status in('booked','cancelled')),
  created_at timestamptz not null default now(),
  -- Two customers can never hold overlapping times, even if they tap together.
  constraint wa_no_overlap exclude using gist(business_id with =, day with =, int4range(start_min, end_min) with &&) where (status = 'booked'));
create table wa_seen(id text primary key, at timestamptz not null default now());
-- Only the bot's server key can read or write these tables.
alter table wa_businesses enable row level security;
alter table wa_chats enable row level security;
alter table wa_bookings enable row level security;
alter table wa_seen enable row level security;
revoke all on wa_businesses, wa_chats, wa_bookings, wa_seen from anon, authenticated;
grant all on wa_businesses, wa_chats, wa_bookings, wa_seen to service_role;
