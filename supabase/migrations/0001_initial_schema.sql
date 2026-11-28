-- WorshipArts School: initial schema
-- Run this once in Supabase: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- Roles:
--   admin   - everything
--   teacher - rosters for their classes; calendar; can assign tasks
--   intern  - their own to-do list; internal calendar
--   student - their own classes, invoices and the student calendar
--   pending - signed in but not yet approved by an admin (sees nothing)

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('admin', 'teacher', 'intern', 'student', 'pending');
create type public.enrollment_status as enum ('enrolled', 'completed', 'withdrawn');
create type public.invoice_status as enum ('draft', 'sent', 'paid', 'void');
create type public.task_status as enum ('todo', 'in_progress', 'done');
create type public.event_audience as enum ('internal', 'students', 'everyone');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row per login account.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  role public.app_role not null default 'pending',
  created_at timestamptz not null default now()
);

-- The student roster. A student may exist here before they ever log in;
-- when someone signs in with the same email, their account is linked automatically.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles (id) on delete set null,
  first_name text not null,
  last_name text not null,
  email text,
  phone text,
  birthdate date,
  guardian_name text,
  guardian_email text,
  guardian_phone text,
  address text,
  notes text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index students_email_key on public.students (lower(email)) where email is not null;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  teacher_id uuid references public.profiles (id) on delete set null,
  term text,                       -- e.g. "Spring 2027"
  schedule text,                   -- e.g. "Tuesdays 6:30-8:00pm"
  location text,
  start_date date,
  end_date date,
  tuition_cents integer not null default 0 check (tuition_cents >= 0),
  capacity integer check (capacity is null or capacity > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  status public.enrollment_status not null default 'enrolled',
  enrolled_at timestamptz not null default now(),
  unique (class_id, student_id)
);

-- Single-row settings table.
create table public.settings (
  id boolean primary key default true check (id),
  school_name text not null default 'WorshipArts School',
  payment_link text,               -- default Zeffy payment form link
  payment_instructions text default 'Please pay online using the link below.',
  invoice_footer text
);
insert into public.settings (id) values (true);

create sequence public.invoice_number_seq start 1001;

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique default nextval('public.invoice_number_seq'),
  student_id uuid not null references public.students (id) on delete restrict,
  issue_date date not null default current_date,
  due_date date,
  status public.invoice_status not null default 'draft',
  payment_link text,               -- overrides the default from settings
  notes text,
  paid_at date,
  payment_note text,               -- e.g. "Zeffy, Nov 3"
  created_at timestamptz not null default now()
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  description text not null,
  amount_cents integer not null,   -- negative for discounts / scholarships
  class_id uuid references public.classes (id) on delete set null,
  position integer not null default 0
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  due_date date,
  status public.task_status not null default 'todo',
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  all_day boolean not null default false,
  audience public.event_audience not null default 'internal',
  class_id uuid references public.classes (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer so they can be used inside RLS policies)
-- ---------------------------------------------------------------------------
create or replace function public.my_role()
returns public.app_role language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'pending'::public.app_role)
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
$$;

create or replace function public.is_staff()  -- admin or teacher
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin', 'teacher')
$$;

create or replace function public.is_team()   -- admin, teacher or intern
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin', 'teacher', 'intern')
$$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select public.my_role() <> 'pending'
$$;

-- The student record belonging to the logged-in user, if any.
create or replace function public.my_student_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.students where profile_id = auth.uid()
$$;

-- Does the logged-in teacher teach this student?
create or replace function public.teaches_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments e
    join public.classes c on c.id = e.class_id
    where e.student_id = p_student_id and c.teacher_id = auth.uid()
  )
$$;

-- Is the logged-in student enrolled in this class?
create or replace function public.in_class(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments e
    where e.class_id = p_class_id and e.student_id = public.my_student_id()
  )
$$;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- New login -> create a profile. If the email matches a roster student, link it
-- and make them a student. The very first account ever created becomes admin.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_student_id uuid;
  v_role public.app_role := 'pending';
  v_name text := coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '');
begin
  if not exists (select 1 from public.profiles) then
    v_role := 'admin';
  else
    select id into v_student_id from public.students
      where lower(email) = lower(new.email) and profile_id is null
      limit 1;
    if v_student_id is not null then
      v_role := 'student';
    end if;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (new.id, new.email, v_name, v_role);

  if v_student_id is not null then
    update public.students set profile_id = new.id where id = v_student_id;
    if v_name = '' then
      update public.profiles p set full_name = s.first_name || ' ' || s.last_name
        from public.students s where s.id = v_student_id and p.id = new.id;
    end if;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- When an admin adds a student whose email already has an account, link them.
create or replace function public.link_student_to_profile()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_profile_id uuid;
begin
  if new.profile_id is null and new.email is not null then
    select id into v_profile_id from public.profiles
      where lower(email) = lower(new.email)
        and not exists (select 1 from public.students s where s.profile_id = profiles.id)
      limit 1;
    if v_profile_id is not null then
      new.profile_id := v_profile_id;
      update public.profiles set role = 'student' where id = v_profile_id and role = 'pending';
    end if;
  end if;
  return new;
end;
$$;

create trigger students_link_profile
  before insert or update of email on public.students
  for each row execute function public.link_student_to_profile();

-- Only admins can change roles or emails on profiles.
create or replace function public.protect_profile_fields()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and auth.uid() is not null  -- allow the SQL editor / server
     and not public.is_admin() then
    raise exception 'Only an admin can change roles or emails';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- Interns may only change the status of their tasks. Track completion time.
create or replace function public.task_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.assigned_to is distinct from old.assigned_to
       or new.due_date is distinct from old.due_date
       or new.created_by is distinct from old.created_by then
      raise exception 'Interns can only update the status of a task';
    end if;
  end if;
  if new.status = 'done' and old.status <> 'done' then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger tasks_guard
  before update on public.tasks
  for each row execute function public.task_guard();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.classes enable row level security;
alter table public.enrollments enable row level security;
alter table public.settings enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.tasks enable row level security;
alter table public.events enable row level security;

-- profiles: see yourself; the team can see everyone (for assigning tasks, teachers, etc.)
create policy "profiles: read own" on public.profiles for select using (id = auth.uid());
create policy "profiles: team reads all" on public.profiles for select using (public.is_team());
create policy "profiles: students read teachers" on public.profiles for select
  using (public.is_approved() and role in ('admin', 'teacher'));
create policy "profiles: update own" on public.profiles for update using (id = auth.uid());
create policy "profiles: admin updates" on public.profiles for update using (public.is_admin());
create policy "profiles: admin deletes" on public.profiles for delete using (public.is_admin());

-- students
create policy "students: admin all" on public.students for all
  using (public.is_admin()) with check (public.is_admin());
create policy "students: teacher reads own students" on public.students for select
  using (public.my_role() = 'teacher' and public.teaches_student(id));
create policy "students: read self" on public.students for select using (profile_id = auth.uid());

-- classes: every approved user can browse; only admins edit (tuition lives here)
create policy "classes: approved read" on public.classes for select using (public.is_approved());
create policy "classes: admin all" on public.classes for all
  using (public.is_admin()) with check (public.is_admin());

-- enrollments
create policy "enrollments: admin all" on public.enrollments for all
  using (public.is_admin()) with check (public.is_admin());
create policy "enrollments: teacher reads own classes" on public.enrollments for select
  using (exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()));
create policy "enrollments: student reads own" on public.enrollments for select
  using (student_id = public.my_student_id());

-- settings
create policy "settings: approved read" on public.settings for select using (public.is_approved());
create policy "settings: admin update" on public.settings for update using (public.is_admin());

-- invoices: admins manage; students see their own (never drafts)
create policy "invoices: admin all" on public.invoices for all
  using (public.is_admin()) with check (public.is_admin());
create policy "invoices: student reads own" on public.invoices for select
  using (student_id = public.my_student_id() and status <> 'draft');

create policy "invoice_items: admin all" on public.invoice_items for all
  using (public.is_admin()) with check (public.is_admin());
create policy "invoice_items: student reads own" on public.invoice_items for select
  using (exists (
    select 1 from public.invoices i
    where i.id = invoice_id and i.student_id = public.my_student_id() and i.status <> 'draft'
  ));

-- tasks: admins and teachers manage; interns see and update their own
create policy "tasks: staff all" on public.tasks for all
  using (public.is_staff()) with check (public.is_staff());
create policy "tasks: intern reads own" on public.tasks for select
  using (public.my_role() = 'intern' and assigned_to = auth.uid());
create policy "tasks: intern updates own" on public.tasks for update
  using (public.my_role() = 'intern' and assigned_to = auth.uid())
  with check (assigned_to = auth.uid());

-- events
create policy "events: team reads all" on public.events for select using (public.is_team());
create policy "events: students read student events" on public.events for select
  using (
    public.my_role() = 'student'
    and audience in ('students', 'everyone')
    and (class_id is null or public.in_class(class_id))
  );
create policy "events: staff all" on public.events for all
  using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Keep-alive endpoint (used by the scheduled GitHub Action so the free
-- Supabase project never pauses). Returns nothing sensitive.
-- ---------------------------------------------------------------------------
create or replace function public.ping()
returns text language sql stable as $$ select 'ok'::text $$;
grant execute on function public.ping() to anon;
