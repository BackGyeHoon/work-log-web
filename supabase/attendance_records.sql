create extension if not exists "pgcrypto";

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  employee_name text not null,
  date date not null,
  clock_in_time timestamptz,
  clock_out_time timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_records_date
  on public.attendance_records (date desc);

create index if not exists idx_attendance_records_employee_name
  on public.attendance_records (employee_name);

create table if not exists public.owner_passwords (
  id smallint primary key default 1 check (id = 1),
  password text not null,
  updated_at timestamptz not null default now()
);

insert into public.owner_passwords (id, password)
values (1, '1234')
on conflict (id) do nothing;
