-- RIPPLE by DIMA: learning, assessment, meetings, library and commerce data model.
-- Apply after 001_initial_identity.sql. Privileged writes are reserved for trusted services.

create or replace function public.is_institution_member(target_institution uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.institution_memberships m
    where m.institution_id = target_institution
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.is_institution_educator(target_institution uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.institution_memberships m
    where m.institution_id = target_institution
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role in ('owner','admin','educator')
  );
$$;

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 180),
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists courses_institution_status_idx on public.courses(institution_id,status);

create or replace function public.is_course_staff(target_course uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.courses c
    join public.institution_memberships m on m.institution_id = c.institution_id
    where c.id = target_course and m.user_id = auth.uid()
      and m.status = 'active' and m.role in ('owner','admin','educator')
  );
$$;

create table if not exists public.course_modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists course_modules_course_order_idx on public.course_modules(course_id,sort_order);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.course_modules(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 180),
  body_markdown text not null default '',
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lessons_module_order_idx on public.lessons(module_id,sort_order);

create table if not exists public.course_enrollments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  learner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','withdrawn','suspended')),
  enrolled_at timestamptz not null default now(),
  unique(course_id,learner_id)
);
create index if not exists course_enrollments_learner_idx on public.course_enrollments(learner_id,status);

create or replace function public.is_course_learner(target_course uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.course_enrollments e
    where e.course_id = target_course and e.learner_id = auth.uid() and e.status = 'active'
  );
$$;

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 180),
  instructions text not null default '',
  due_at timestamptz,
  max_points numeric(8,2) not null default 100 check (max_points >= 0),
  status text not null default 'draft' check (status in ('draft','published','closed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists assignments_course_status_idx on public.assignments(course_id,status);

create table if not exists public.assignment_submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  learner_id uuid not null references auth.users(id) on delete cascade,
  response_text text not null default '',
  storage_key text,
  submitted_at timestamptz not null default now(),
  status text not null default 'submitted' check (status in ('submitted','resubmitted','returned')),
  unique(assignment_id,learner_id)
);

create table if not exists public.assignment_grades (
  submission_id uuid primary key references public.assignment_submissions(id) on delete cascade,
  points_awarded numeric(8,2) not null check (points_awarded >= 0),
  feedback text not null default '',
  graded_by uuid not null references auth.users(id),
  graded_at timestamptz not null default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null check (char_length(trim(title)) between 2 and 180),
  instructions text not null default '',
  duration_seconds integer not null check (duration_seconds between 60 and 86400),
  available_from timestamptz,
  available_until timestamptz,
  status text not null default 'draft' check (status in ('draft','published','closed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (available_until is null or available_from is null or available_until > available_from)
);
create index if not exists exams_institution_status_idx on public.exams(institution_id,status);

create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question_type text not null check (question_type in ('single_choice','multiple_choice','short_answer','essay')),
  prompt text not null,
  points numeric(8,2) not null default 1 check (points >= 0),
  sort_order integer not null default 0
);
create index if not exists exam_questions_exam_order_idx on public.exam_questions(exam_id,sort_order);

create table if not exists public.exam_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  option_text text not null,
  sort_order integer not null default 0
);

-- Correct answers are deliberately stored separately from learner-visible options.
create table if not exists public.exam_answer_keys (
  question_id uuid primary key references public.exam_questions(id) on delete cascade,
  answer jsonb not null,
  explanation text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  learner_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique(exam_id,learner_id,id)
);
create index if not exists exam_attempts_learner_idx on public.exam_attempts(learner_id,status);

create table if not exists public.exam_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.exam_questions(id) on delete cascade,
  answer jsonb not null default 'null'::jsonb,
  saved_at timestamptz not null default now(),
  unique(attempt_id,question_id)
);

create table if not exists public.exam_results (
  attempt_id uuid primary key references public.exam_attempts(id) on delete cascade,
  score numeric(10,2) not null check (score >= 0),
  maximum_score numeric(10,2) not null check (maximum_score >= 0),
  feedback text not null default '',
  reviewed_by uuid references auth.users(id),
  published_at timestamptz
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  course_id uuid references public.courses(id) on delete set null,
  title text not null check (char_length(trim(title)) between 2 and 180),
  room_name text not null unique,
  scheduled_start timestamptz not null,
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 1440),
  status text not null default 'scheduled' check (status in ('scheduled','live','ended','cancelled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists meetings_institution_schedule_idx on public.meetings(institution_id,scheduled_start);

create or replace function public.is_meeting_staff(target_meeting uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $
  select exists (
    select 1 from public.meetings mt
    join public.institution_memberships im on im.institution_id = mt.institution_id
    where mt.id = target_meeting and im.user_id = auth.uid()
      and im.status = 'active' and im.role in ('owner','admin','educator')
  );
$;

create table if not exists public.meeting_participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'participant' check (role in ('host','moderator','participant')),
  joined_at timestamptz,
  left_at timestamptz,
  attendance_seconds integer not null default 0 check (attendance_seconds >= 0),
  unique(meeting_id,user_id)
);

create or replace function public.is_meeting_participant(target_meeting uuid)
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $
  select exists (
    select 1 from public.meeting_participants mp
    where mp.meeting_id = target_meeting and mp.user_id = auth.uid()
  );
$;


create table if not exists public.library_resources (
  id uuid primary key default gen_random_uuid(),
  institution_id uuid not null references public.institutions(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 2 and 180),
  description text not null default '',
  object_key text not null,
  mime_type text,
  is_published boolean not null default false,
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists library_resources_institution_idx on public.library_resources(institution_id,is_published);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  notification_type text not null default 'general',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_unread_idx on public.notifications(user_id,read_at,created_at desc);

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  institution_id uuid references public.institutions(id) on delete set null,
  provider text not null default 'paystack',
  reference text not null unique,
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'NGN' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'pending' check (status in ('pending','paid','failed','refunded')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  verified_at timestamptz
);
create index if not exists payment_transactions_user_idx on public.payment_transactions(user_id,created_at desc);

-- Row-level security for all learner and institution data.
alter table public.courses enable row level security;
alter table public.course_modules enable row level security;
alter table public.lessons enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.assignment_grades enable row level security;
alter table public.exams enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_options enable row level security;
alter table public.exam_answer_keys enable row level security;
alter table public.exam_attempts enable row level security;
alter table public.exam_answers enable row level security;
alter table public.exam_results enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_participants enable row level security;
alter table public.library_resources enable row level security;
alter table public.notifications enable row level security;
alter table public.payment_transactions enable row level security;

create policy "courses_read_member_or_staff" on public.courses for select to authenticated
using (public.is_institution_member(institution_id) and (status='published' or public.is_institution_educator(institution_id)));
create policy "courses_insert_staff" on public.courses for insert to authenticated
with check (public.is_institution_educator(institution_id) and created_by=auth.uid());
create policy "courses_update_staff" on public.courses for update to authenticated
using (public.is_institution_educator(institution_id)) with check (public.is_institution_educator(institution_id));

create policy "modules_read_course" on public.course_modules for select to authenticated
using (public.is_course_staff(course_id) or (exists(select 1 from public.courses c where c.id=course_id and c.status='published' and public.is_institution_member(c.institution_id))));
create policy "modules_manage_staff" on public.course_modules for all to authenticated
using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id));

create policy "lessons_read_published" on public.lessons for select to authenticated
using (
  exists(select 1 from public.course_modules cm join public.courses c on c.id=cm.course_id
    where cm.id=module_id and public.is_course_staff(c.id))
  or (status='published' and exists(select 1 from public.course_modules cm join public.courses c on c.id=cm.course_id
    where cm.id=module_id and c.status='published' and public.is_institution_member(c.institution_id)))
);
create policy "lessons_manage_staff" on public.lessons for all to authenticated
using (exists(select 1 from public.course_modules cm where cm.id=module_id and public.is_course_staff(cm.course_id)))
with check (exists(select 1 from public.course_modules cm where cm.id=module_id and public.is_course_staff(cm.course_id)));

create policy "enrollments_read_self_or_staff" on public.course_enrollments for select to authenticated
using (learner_id=auth.uid() or public.is_course_staff(course_id));
create policy "enrollments_self_enroll_published" on public.course_enrollments for insert to authenticated
with check (learner_id=auth.uid() and status='active' and exists(
  select 1 from public.courses c where c.id=course_id and c.status='published' and public.is_institution_member(c.institution_id)
));
create policy "enrollments_manage_staff" on public.course_enrollments for update to authenticated
using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id));

create policy "assignments_read_course" on public.assignments for select to authenticated
using (public.is_course_staff(course_id) or (status='published' and public.is_course_learner(course_id)));
create policy "assignments_manage_staff" on public.assignments for all to authenticated
using (public.is_course_staff(course_id)) with check (public.is_course_staff(course_id));

create policy "submissions_read_self_or_staff" on public.assignment_submissions for select to authenticated
using (learner_id=auth.uid() or exists(select 1 from public.assignments a where a.id=assignment_id and public.is_course_staff(a.course_id)));
create policy "submissions_insert_own" on public.assignment_submissions for insert to authenticated
with check (learner_id=auth.uid() and exists(select 1 from public.assignments a where a.id=assignment_id and a.status='published' and public.is_course_learner(a.course_id)));
create policy "submissions_update_own" on public.assignment_submissions for update to authenticated
using (learner_id=auth.uid()) with check (learner_id=auth.uid());

create policy "grades_read_learner_or_staff" on public.assignment_grades for select to authenticated
using (exists(select 1 from public.assignment_submissions s where s.id=submission_id and
  (s.learner_id=auth.uid() or exists(select 1 from public.assignments a where a.id=s.assignment_id and public.is_course_staff(a.course_id)))));
create policy "grades_manage_staff" on public.assignment_grades for all to authenticated
using (exists(select 1 from public.assignment_submissions s join public.assignments a on a.id=s.assignment_id where s.id=submission_id and public.is_course_staff(a.course_id)))
with check (exists(select 1 from public.assignment_submissions s join public.assignments a on a.id=s.assignment_id where s.id=submission_id and public.is_course_staff(a.course_id)));

create policy "exams_read_eligible" on public.exams for select to authenticated
using (public.is_institution_educator(institution_id) or
  (status='published' and public.is_institution_member(institution_id) and (course_id is null or public.is_course_learner(course_id))));
create policy "exams_manage_staff" on public.exams for all to authenticated
using (public.is_institution_educator(institution_id)) with check (public.is_institution_educator(institution_id));

create policy "questions_read_eligible" on public.exam_questions for select to authenticated
using (exists(select 1 from public.exams e where e.id=exam_id and
  (public.is_institution_educator(e.institution_id) or (e.status='published' and public.is_institution_member(e.institution_id) and (e.course_id is null or public.is_course_learner(e.course_id))))));
create policy "questions_manage_staff" on public.exam_questions for all to authenticated
using (exists(select 1 from public.exams e where e.id=exam_id and public.is_institution_educator(e.institution_id)))
with check (exists(select 1 from public.exams e where e.id=exam_id and public.is_institution_educator(e.institution_id)));

create policy "options_read_eligible" on public.exam_options for select to authenticated
using (exists(select 1 from public.exam_questions q join public.exams e on e.id=q.exam_id where q.id=question_id and
  (public.is_institution_educator(e.institution_id) or (e.status='published' and public.is_institution_member(e.institution_id) and (e.course_id is null or public.is_course_learner(e.course_id))))));
create policy "options_manage_staff" on public.exam_options for all to authenticated
using (exists(select 1 from public.exam_questions q join public.exams e on e.id=q.exam_id where q.id=question_id and public.is_institution_educator(e.institution_id)))
with check (exists(select 1 from public.exam_questions q join public.exams e on e.id=q.exam_id where q.id=question_id and public.is_institution_educator(e.institution_id)));

create policy "answer_keys_staff_only" on public.exam_answer_keys for select to authenticated
using (exists(select 1 from public.exam_questions q join public.exams e on e.id=q.exam_id where q.id=question_id and public.is_institution_educator(e.institution_id)));

create policy "attempts_read_self_or_staff" on public.exam_attempts for select to authenticated
using (learner_id=auth.uid() or exists(select 1 from public.exams e where e.id=exam_id and public.is_institution_educator(e.institution_id)));
create policy "attempts_start_eligible" on public.exam_attempts for insert to authenticated
with check (learner_id=auth.uid() and status='in_progress' and exists(
  select 1 from public.exams e where e.id=exam_id and e.status='published' and public.is_institution_member(e.institution_id)
    and (e.course_id is null or public.is_course_learner(e.course_id))
    and (e.available_from is null or e.available_from<=now())
    and (e.available_until is null or e.available_until>=now())
));
-- Learners submit an attempt through this narrowly scoped RPC; they cannot rewrite
-- attempt ownership, exam linkage, start time or result fields directly.
create or replace function public.submit_exam_attempt(target_attempt uuid)
returns void language plpgsql security definer
set search_path = public, pg_temp
as $
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  update public.exam_attempts
    set status='submitted', submitted_at=now()
    where id=target_attempt and learner_id=auth.uid() and status='in_progress';
  if not found then
    raise exception 'Attempt not found or already submitted';
  end if;
end;
$;
grant execute on function public.submit_exam_attempt(uuid) to authenticated;

create policy "answers_read_self_or_staff" on public.exam_answers for select to authenticated
using (exists(select 1 from public.exam_attempts a where a.id=attempt_id and
  (a.learner_id=auth.uid() or exists(select 1 from public.exams e where e.id=a.exam_id and public.is_institution_educator(e.institution_id)))));
create policy "answers_save_during_attempt" on public.exam_answers for all to authenticated
using (exists(select 1 from public.exam_attempts a join public.exam_questions q on q.exam_id=a.exam_id
  where a.id=attempt_id and q.id=question_id and a.learner_id=auth.uid() and a.status='in_progress'))
with check (exists(select 1 from public.exam_attempts a join public.exam_questions q on q.exam_id=a.exam_id
  where a.id=attempt_id and q.id=question_id and a.learner_id=auth.uid() and a.status='in_progress'));

create policy "results_read_self_or_staff" on public.exam_results for select to authenticated
using (exists(select 1 from public.exam_attempts a join public.exams e on e.id=a.exam_id
  where a.id=attempt_id and (a.learner_id=auth.uid() or public.is_institution_educator(e.institution_id))));

create policy "meetings_read_participants_or_staff" on public.meetings for select to authenticated
using (public.is_meeting_staff(id) or public.is_meeting_participant(id));
create policy "meetings_manage_staff" on public.meetings for all to authenticated
using (public.is_institution_educator(institution_id)) with check (public.is_institution_educator(institution_id) and created_by=auth.uid());
create policy "meeting_participants_read_self_or_staff" on public.meeting_participants for select to authenticated
using (user_id=auth.uid() or public.is_meeting_staff(meeting_id));
create policy "meeting_participants_manage_staff" on public.meeting_participants for all to authenticated
using (public.is_meeting_staff(meeting_id))
with check (public.is_meeting_staff(meeting_id));

create policy "library_read_member_or_staff" on public.library_resources for select to authenticated
using (public.is_institution_educator(institution_id) or (is_published and public.is_institution_member(institution_id)));
create policy "library_manage_staff" on public.library_resources for all to authenticated
using (public.is_institution_educator(institution_id)) with check (public.is_institution_educator(institution_id) and uploaded_by=auth.uid());

create policy "notifications_read_own" on public.notifications for select to authenticated using (user_id=auth.uid());
create policy "notifications_update_own" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create policy "payments_read_owner_or_institution_admin" on public.payment_transactions for select to authenticated
using (user_id=auth.uid() or (institution_id is not null and public.is_institution_manager(institution_id)));

-- Explicit grants; RLS policies above remain the actual row-access boundary.
grant select, insert, update on public.courses to authenticated;
grant select, insert, update, delete on public.course_modules, public.lessons to authenticated;
grant select, insert, update on public.course_enrollments to authenticated;
grant select, insert, update on public.assignments, public.assignment_submissions to authenticated;
grant select, insert, update on public.assignment_grades to authenticated;
grant select, insert, update on public.exams, public.exam_questions, public.exam_options to authenticated;
grant select on public.exam_answer_keys, public.exam_results to authenticated;
grant select, insert on public.exam_attempts to authenticated;
revoke update, delete on public.exam_attempts from authenticated;
grant select, insert, update, delete on public.exam_answers to authenticated;
grant select, insert, update on public.meetings, public.meeting_participants to authenticated;
grant select, insert, update on public.library_resources to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select on public.payment_transactions to authenticated;

-- These records are written by trusted Workers/webhooks only, not by browser clients.
revoke insert, update, delete on public.exam_answer_keys, public.exam_results, public.payment_transactions from authenticated;
