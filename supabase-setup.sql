-- ============================================================
-- DUGSI — Supabase Setup
-- Run each block in order in the Supabase SQL Editor
-- ============================================================


-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('teacher', 'student')),
  full_name text not null default '',
  teacher_id uuid references public.profiles(id) on delete set null,
  current_surah int,
  current_ayah int,
  quran_direction text default 'fatiha_down' check (quran_direction in ('fatiha_down', 'nas_up')),
  monthly_rate_cents int default 0,
  parent_name text default '',
  contact_number text default '',
  emergency_number text default '',
  allergies text default '',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

-- Teachers can see their own profile + all their students
create policy "teachers see own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "teachers see their students"
  on public.profiles for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid()
      and p.role = 'teacher'
      and public.profiles.teacher_id = auth.uid()
    )
  );

-- Students can only see their own profile
create policy "students see own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Teachers can update their own profile and their students
create policy "teachers update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "teachers update their students"
  on public.profiles for update
  using (
    teacher_id = auth.uid()
  );

-- Only the trigger (service role) inserts profiles
create policy "service role inserts profiles"
  on public.profiles for insert
  with check (true);


-- ============================================================
-- 2. PROFILE CREATION TRIGGER
-- Fires when a new user signs up — creates their profile row
-- ============================================================
create or replace function public.handle_new_user()
returns trigger as $$
declare
  v_role text;
  v_teacher_id uuid;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'teacher');

  -- If metadata includes a teacher_id, this user is a student
  if new.raw_user_meta_data->>'teacher_id' is not null then
    v_role := 'student';
    v_teacher_id := (new.raw_user_meta_data->>'teacher_id')::uuid;
  end if;

  insert into public.profiles (id, role, full_name, teacher_id)
  values (
    new.id,
    v_role,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    v_teacher_id
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ============================================================
-- 3. MISTAKES TABLE
-- ============================================================
create table public.mistakes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  surah_number int not null,
  ayah_number int not null,
  note text default '',
  resolved_at timestamptz,
  created_at timestamptz default now()
);

alter table public.mistakes enable row level security;

create policy "teachers manage their students mistakes"
  on public.mistakes for all
  using (teacher_id = auth.uid());

create policy "students see own mistakes"
  on public.mistakes for select
  using (student_id = auth.uid());


-- ============================================================
-- 4. PAYMENTS TABLE
-- ============================================================
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  month int not null check (month between 1 and 12),
  year int not null,
  amount_cents int not null default 0,
  status text not null default 'unpaid' check (status in ('paid', 'unpaid')),
  paid_at timestamptz,
  created_at timestamptz default now(),
  unique (student_id, month, year)
);

alter table public.payments enable row level security;

create policy "teachers manage their students payments"
  on public.payments for all
  using (teacher_id = auth.uid());

create policy "students see own payments"
  on public.payments for select
  using (student_id = auth.uid());


-- ============================================================
-- 5. ATTENDANCE TABLE
-- ============================================================
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late', 'excused')),
  class_id uuid,
  created_at timestamptz default now(),
  unique (student_id, date)
);

alter table public.attendance enable row level security;

create policy "teachers manage attendance"
  on public.attendance for all
  using (teacher_id = auth.uid());

create policy "students see own attendance"
  on public.attendance for select
  using (student_id = auth.uid());


-- ============================================================
-- 6. CLASSES TABLE
-- ============================================================
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text default '',
  color text default '#2d6a4f',
  created_at timestamptz default now()
);

alter table public.classes enable row level security;

create policy "teachers manage their classes"
  on public.classes for all
  using (teacher_id = auth.uid());


-- ============================================================
-- Done! Copy your Supabase URL and anon key into js/config.js
-- ============================================================
