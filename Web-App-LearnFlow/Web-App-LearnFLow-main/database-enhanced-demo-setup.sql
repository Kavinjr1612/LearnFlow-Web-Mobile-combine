-- Enhanced Demo Data Setup Function
-- Run this after creating all auth users in Supabase Auth Dashboard

-- Drop the function if it exists
drop function if exists setup_enhanced_demo_data();

-- Create the enhanced demo data setup function
create or replace function setup_enhanced_demo_data()
returns void
language plpgsql
security definer
as $$
declare
  v_super_admin_id uuid;
  v_cs_admin_id uuid;
  v_ee_admin_id uuid;
  v_me_admin_id uuid;
  v_cs_instructor_id uuid;
  v_ee_instructor_id uuid;
  v_me_instructor_id uuid;
  v_student1_id uuid;
  v_student2_id uuid;
  v_student3_id uuid;
  v_student4_id uuid;
  v_student5_id uuid;
  v_student6_id uuid;
  
  v_cs_dept_id uuid;
  v_ee_dept_id uuid;
  v_me_dept_id uuid;
  
  v_cs_course1_id uuid;
  v_ee_course1_id uuid;
  v_me_course1_id uuid;
  
  v_workshop1_id uuid;
  v_workshop2_id uuid;
  v_workshop3_id uuid;
  v_workshop4_id uuid;
  v_workshop5_id uuid;
  v_workshop6_id uuid;
begin
  raise notice 'Starting enhanced demo data setup...';
  
  -- Get user IDs from auth.users
  select id into v_super_admin_id from auth.users where email = 'super@admin.com';
  select id into v_cs_admin_id from auth.users where email = 'cs-admin@test.com';
  select id into v_ee_admin_id from auth.users where email = 'ee-admin@test.com';
  select id into v_me_admin_id from auth.users where email = 'me-admin@test.com';
  select id into v_cs_instructor_id from auth.users where email = 'cs-instructor@test.com';
  select id into v_ee_instructor_id from auth.users where email = 'ee-instructor@test.com';
  select id into v_me_instructor_id from auth.users where email = 'me-instructor@test.com';
  select id into v_student1_id from auth.users where email = 'student1@test.com';
  select id into v_student2_id from auth.users where email = 'student2@test.com';
  select id into v_student3_id from auth.users where email = 'student3@test.com';
  select id into v_student4_id from auth.users where email = 'student4@test.com';
  select id into v_student5_id from auth.users where email = 'student5@test.com';
  select id into v_student6_id from auth.users where email = 'student6@test.com';
  
  -- Get department IDs
  select id into v_cs_dept_id from departments where code = 'CS';
  select id into v_ee_dept_id from departments where code = 'EE';
  select id into v_me_dept_id from departments where code = 'ME';
  
  raise notice 'Assigning users to departments...';
  
  -- Update profiles with department assignments and names
  update profiles set department_id = null, name = 'Super Admin' where id = v_super_admin_id;
  update profiles set department_id = v_cs_dept_id, name = 'CS Department Admin' where id = v_cs_admin_id;
  update profiles set department_id = v_ee_dept_id, name = 'EE Department Admin' where id = v_ee_admin_id;
  update profiles set department_id = v_me_dept_id, name = 'ME Department Admin' where id = v_me_admin_id;
  update profiles set department_id = v_cs_dept_id, name = 'CS Instructor' where id = v_cs_instructor_id;
  update profiles set department_id = v_ee_dept_id, name = 'EE Instructor' where id = v_ee_instructor_id;
  update profiles set department_id = v_me_dept_id, name = 'ME Instructor' where id = v_me_instructor_id;
  update profiles set department_id = v_cs_dept_id, name = 'Alice Johnson', student_id = 'CS2024001' where id = v_student1_id;
  update profiles set department_id = v_ee_dept_id, name = 'Bob Smith', student_id = 'EE2024001' where id = v_student2_id;
  update profiles set department_id = v_me_dept_id, name = 'Carol Williams', student_id = 'ME2024001' where id = v_student3_id;
  update profiles set department_id = v_cs_dept_id, name = 'David Brown', student_id = 'CS2024002' where id = v_student4_id;
  update profiles set department_id = v_ee_dept_id, name = 'Emma Davis', student_id = 'EE2024002' where id = v_student5_id;
  update profiles set department_id = v_me_dept_id, name = 'Frank Miller', student_id = 'ME2024002' where id = v_student6_id;
  
  raise notice 'Assigning roles...';
  
  -- Assign roles
  insert into user_roles (user_id, role) values
    (v_super_admin_id, 'super_admin'),
    (v_cs_admin_id, 'department_admin'),
    (v_ee_admin_id, 'department_admin'),
    (v_me_admin_id, 'department_admin'),
    (v_cs_instructor_id, 'instructor'),
    (v_ee_instructor_id, 'instructor'),
    (v_me_instructor_id, 'instructor'),
    (v_student1_id, 'student'),
    (v_student2_id, 'student'),
    (v_student3_id, 'student'),
    (v_student4_id, 'student'),
    (v_student5_id, 'student'),
    (v_student6_id, 'student')
  on conflict (user_id, role) do nothing;
  
  raise notice 'Creating CS department course...';
  
  -- CS Department Course
  insert into courses (title, description, instructor_id, instructor_name, department_id, category, level, duration, thumbnail)
  values 
    ('Full-Stack React & TypeScript', 'Master modern React development from JSX and component architecture to state management hooks (useState, useEffect) and TypeScript integration.', 
     v_cs_instructor_id, (select name from public.profiles where id = v_cs_instructor_id limit 1), v_cs_dept_id, 'Web Development', 'beginner', '6 weeks', 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800')
  returning id into v_cs_course1_id;
  
  -- CS Course Lessons
  insert into lessons (course_id, title, description, video_url, duration, order_index)
  values 
    (v_cs_course1_id, 'React & JSX Fundamentals', 'Learn React components, JSX syntax, props, and building interactive UIs.', 'https://www.youtube.com/watch?v=SqcY0GlETPk', '45 min', 1),
    (v_cs_course1_id, 'State Management with useState', 'Understand how React state works and how to update UI dynamically using useState.', 'https://www.youtube.com/watch?v=O6P86uwfdR0', '15 min', 2),
    (v_cs_course1_id, 'Side Effects with useEffect', 'Run side effects, fetch data, and manage component lifecycles with useEffect.', 'https://www.youtube.com/watch?v=gv9ugDJ1ynU', '20 min', 3),
    (v_cs_course1_id, 'TypeScript with React', 'Add static typing to React props, hooks, events, and components with TypeScript.', 'https://www.youtube.com/watch?v=TPACABQTHvM', '35 min', 4);
  
  raise notice 'Creating EE department course...';
  
  -- EE Department Course
  insert into courses (title, description, instructor_id, instructor_name, department_id, category, level, duration, thumbnail)
  values 
    ('Circuit Analysis & Embedded Electronics', 'Build a solid foundation in electrical engineering covering Ohm''s law, series and parallel networks, Kirchhoff''s laws, and microcontroller systems.', 
     v_ee_instructor_id, (select name from public.profiles where id = v_ee_instructor_id limit 1), v_ee_dept_id, 'Electronics', 'beginner', '6 weeks', 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800')
  returning id into v_ee_course1_id;
  
  -- EE Course Lessons
  insert into lessons (course_id, title, description, video_url, duration, order_index)
  values 
    (v_ee_course1_id, 'Voltage, Current & Ohm''s Law', 'Understand electrical voltage, current, resistance, and how to apply Ohm''s law.', 'https://www.youtube.com/watch?v=_rSHqvjDksg', '25 min', 1),
    (v_ee_course1_id, 'Series and Parallel Circuits', 'Analyze equivalent resistance, voltage drops, and branch currents in circuits.', 'https://www.youtube.com/watch?v=7mdc-lRrW1c', '30 min', 2),
    (v_ee_course1_id, 'Kirchhoff''s Voltage & Current Laws', 'Solve multi-loop electrical networks using Kirchhoff''s junction and loop rules.', 'https://www.youtube.com/watch?v=2Zu3ppq3n8I', '35 min', 3),
    (v_ee_course1_id, 'Introduction to Microcontrollers', 'Explore microcontroller architecture, GPIO pins, and embedded hardware interfacing.', 'https://www.youtube.com/watch?v=RmD7UgKvUnY', '20 min', 4);
  
  raise notice 'Creating ME department course...';
  
  -- ME Department Course
  insert into courses (title, description, instructor_id, instructor_name, department_id, category, level, duration, thumbnail)
  values 
    ('Engineering Thermodynamics & Fluid Mechanics', 'Explore energy conservation, entropy, hydrostatics, and Bernoulli''s principle for solving real-world thermal and fluid engineering problems.', 
     v_me_instructor_id, (select name from public.profiles where id = v_me_instructor_id limit 1), v_me_dept_id, 'Thermal & Fluid Systems', 'intermediate', '6 weeks', 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?w=800')
  returning id into v_me_course1_id;
  
  -- ME Course Lessons
  insert into lessons (course_id, title, description, video_url, duration, order_index)
  values 
    (v_me_course1_id, 'First & Zeroth Laws of Thermodynamics', 'Learn thermal equilibrium, system boundaries, and conservation of energy.', 'https://www.youtube.com/watch?v=fSEFfWf2au0', '12 min', 1),
    (v_me_course1_id, 'Second Law of Thermodynamics & Entropy', 'Understand entropy, irreversibility, and heat flow direction in thermal systems.', 'https://www.youtube.com/watch?v=Vc8mmZTrNtI', '15 min', 2),
    (v_me_course1_id, 'Fluids at Rest & Hydrostatic Pressure', 'Study fluid density, hydrostatic pressure, Pascal''s principle, and buoyancy.', 'https://www.youtube.com/watch?v=b5SqYuWT4-4', '12 min', 3),
    (v_me_course1_id, 'Bernoulli''s Equation & Fluid Flow', 'Apply energy conservation to moving fluids using Bernoulli''s equation.', 'https://www.youtube.com/watch?v=uqyLOuAzbvo', '18 min', 4);
  
  raise notice 'Creating workshops...';
  
  -- Workshops
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('React Best Practices Workshop', 'Hands-on workshop covering React performance optimization and best practices.', 
     v_cs_instructor_id, (select name from public.profiles where id = v_cs_instructor_id limit 1), v_cs_dept_id, 'Web Development', 'https://images.unsplash.com/photo-1633356122544-f134324a6cee', 30, 'upcoming')
  returning id into v_workshop1_id;
  
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('Web Accessibility Workshop', 'Learn to build accessible web applications with WCAG 2.1 compliance.', 
     v_cs_instructor_id, (select name from public.profiles where id = v_cs_instructor_id limit 1), v_cs_dept_id, 'Web Development', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085', 25, 'ongoing')
  returning id into v_workshop2_id;
  
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('PCB Design Workshop', 'Practical PCB design using industry-standard tools.', 
     v_ee_instructor_id, (select name from public.profiles where id = v_ee_instructor_id limit 1), v_ee_dept_id, 'Electronics', 'https://images.unsplash.com/photo-1518770660439-4636190af475', 20, 'upcoming')
  returning id into v_workshop3_id;
  
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('Arduino Projects Workshop', 'Build exciting projects with Arduino microcontrollers.', 
     v_ee_instructor_id, (select name from public.profiles where id = v_ee_instructor_id limit 1), v_ee_dept_id, 'Electronics', 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0', 25, 'completed')
  returning id into v_workshop4_id;
  
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('3D Printing Techniques', 'Learn advanced 3D printing techniques and materials.', 
     v_me_instructor_id, (select name from public.profiles where id = v_me_instructor_id limit 1), v_me_dept_id, 'Manufacturing', 'https://images.unsplash.com/photo-1581094794329-c8112a89af12', 15, 'ongoing')
  returning id into v_workshop5_id;
  
  insert into workshops (title, description, instructor_id, instructor_name, department_id, category, thumbnail, max_students, status)
  values 
    ('CNC Machining Basics', 'Introduction to CNC programming and operation.', 
     v_me_instructor_id, (select name from public.profiles where id = v_me_instructor_id limit 1), v_me_dept_id, 'Manufacturing', 'https://images.unsplash.com/photo-1565089953238-0bcf8c8eb5ef', 12, 'upcoming')
  returning id into v_workshop6_id;
  
  -- Workshop Sessions
  insert into workshop_sessions (workshop_id, date, start_time, end_time, vimeo_live_url, is_live)
  values 
    (v_workshop1_id, (current_date + interval '7 days')::date, '09:00:00', '12:00:00', null, false),
    (v_workshop1_id, (current_date + interval '14 days')::date, '09:00:00', '12:00:00', null, false),
    (v_workshop2_id, (current_date - interval '3 days')::date, '14:00:00', '16:00:00', null, false),
    (v_workshop2_id, (current_date + interval '4 days')::date, '14:00:00', '16:00:00', null, false),
    (v_workshop3_id, (current_date + interval '10 days')::date, '10:00:00', '14:00:00', null, false),
    (v_workshop4_id, (current_date - interval '30 days')::date, '13:00:00', '16:00:00', null, false),
    (v_workshop5_id, (current_date - interval '5 days')::date, '13:00:00', '16:00:00', null, false),
    (v_workshop5_id, (current_date + interval '2 days')::date, '13:00:00', '16:00:00', null, false),
    (v_workshop6_id, (current_date + interval '15 days')::date, '09:00:00', '13:00:00', null, false);
  
  raise notice 'Creating enrollments...';
  
  -- Course Enrollments
  insert into course_enrollments (course_id, student_id)
  values 
    (v_cs_course1_id, v_student1_id),
    (v_ee_course1_id, v_student2_id),
    (v_me_course1_id, v_student3_id),
    (v_cs_course1_id, v_student4_id),
    (v_ee_course1_id, v_student5_id),
    (v_me_course1_id, v_student6_id)
  on conflict do nothing;
  
  -- Workshop Enrollments
  insert into workshop_enrollments (workshop_id, student_id)
  values 
    (v_workshop1_id, v_student1_id),
    (v_workshop2_id, v_student1_id),
    (v_workshop3_id, v_student2_id),
    (v_workshop4_id, v_student2_id),
    (v_workshop5_id, v_student3_id),
    (v_workshop6_id, v_student3_id),
    (v_workshop1_id, v_student4_id),
    (v_workshop2_id, v_student4_id),
    (v_workshop3_id, v_student5_id),
    (v_workshop4_id, v_student5_id),
    (v_workshop5_id, v_student6_id),
    (v_workshop6_id, v_student6_id)
  on conflict do nothing;
  
  raise notice 'Creating progress data...';
  
  -- Course Progress
  insert into course_progress (user_id, course_id, completion_percentage, last_accessed, total_time_spent)
  values 
    (v_student1_id, v_cs_course1_id, 25, now() - interval '1 day', 600),
    (v_student2_id, v_ee_course1_id, 25, now() - interval '2 days', 600),
    (v_student3_id, v_me_course1_id, 25, now() - interval '2 days', 600),
    (v_student4_id, v_cs_course1_id, 50, now() - interval '1 day', 1200),
    (v_student5_id, v_ee_course1_id, 0, now() - interval '3 days', 0),
    (v_student6_id, v_me_course1_id, 0, now() - interval '1 day', 0)
  on conflict do nothing;
  
  -- Lesson Progress (for students with course progress)
  insert into lesson_progress (course_progress_id, lesson_id, completed, time_spent, video_watch_time, current_position, last_watched)
  select 
    cp.id,
    l.id,
    (random() > 0.3)::boolean,
    floor(random() * 1800)::integer,
    floor(random() * 1800)::integer,
    floor(random() * 1800)::integer,
    now() - (floor(random() * 7)::int || ' days')::interval
  from course_progress cp
  join lessons l on l.course_id = cp.course_id
  where cp.completion_percentage > 0
  on conflict do nothing;
  
  raise notice 'Creating comments and certificates...';
  
  -- Comments on workshops
  insert into comments (workshop_id, user_id, user_name, message, created_at)
  values 
    (v_workshop2_id, v_student1_id, (select name from public.profiles where id = v_student1_id), 'Great workshop! Learned a lot about accessibility best practices.', now() - interval '2 days'),
    (v_workshop4_id, v_student2_id, (select name from public.profiles where id = v_student2_id), 'The Arduino projects were very hands-on and practical.', now() - interval '25 days'),
    (v_workshop2_id, v_student4_id, (select name from public.profiles where id = v_student4_id), 'Really helpful for understanding ARIA attributes.', now() - interval '1 day'),
    (v_workshop4_id, v_student5_id, (select name from public.profiles where id = v_student5_id), 'Looking forward to applying these skills in my projects!', now() - interval '25 days');
  
  -- Certificates for completed workshops
  insert into certificates (workshop_id, workshop_title, student_id, student_name, instructor_id, instructor_name, issued_at)
  values 
    (
      v_workshop4_id,
      (select title from workshops where id = v_workshop4_id),
      v_student2_id,
      (select name from public.profiles where id = v_student2_id),
      (select instructor_id from workshops where id = v_workshop4_id),
      (select name from public.profiles where id = (select instructor_id from workshops where id = v_workshop4_id)),
      now() - interval '25 days'
    ),
    (
      v_workshop4_id,
      (select title from workshops where id = v_workshop4_id),
      v_student5_id,
      (select name from public.profiles where id = v_student5_id),
      (select instructor_id from workshops where id = v_workshop4_id),
      (select name from public.profiles where id = (select instructor_id from workshops where id = v_workshop4_id)),
      now() - interval '25 days'
    );
  
  raise notice 'Creating notifications...';
  
  -- Notifications
  insert into notifications (user_id, item_id, item_title, item_type, type, message, is_read, created_at)
  values 
    -- Enrollment confirmations
    (v_student1_id, v_cs_course1_id::text, 'Introduction to React', 'course', 'enrollment', 'You have been enrolled in Introduction to React', true, now() - interval '29 days'),
    (v_student1_id, v_cs_course2_id::text, 'Advanced JavaScript', 'course', 'enrollment', 'You have been enrolled in Advanced JavaScript', true, now() - interval '27 days'),
    (v_student2_id, v_ee_course1_id::text, 'Circuit Analysis Fundamentals', 'course', 'enrollment', 'You have been enrolled in Circuit Analysis Fundamentals', true, now() - interval '28 days'),
    (v_student3_id, v_me_course1_id::text, 'Thermodynamics Basics', 'course', 'enrollment', 'You have been enrolled in Thermodynamics Basics', true, now() - interval '26 days'),
    -- Workshop notifications
    (v_student1_id, v_workshop1_id::text, 'React Best Practices Workshop', 'workshop', 'workshop_update', 'React Best Practices Workshop starts in 7 days', false, now() - interval '6 days'),
    (v_student2_id, v_workshop3_id::text, 'PCB Design Workshop', 'workshop', 'workshop_update', 'PCB Design Workshop starts in 10 days', false, now() - interval '9 days'),
    (v_student3_id, v_workshop6_id::text, 'CNC Machining Basics', 'workshop', 'workshop_update', 'CNC Machining Basics starts in 15 days', false, now() - interval '14 days'),
    -- Certificate notifications
    (v_student2_id, v_workshop4_id::text, 'Arduino Projects Workshop', 'workshop', 'certificate_issued', 'Your certificate for Arduino Projects Workshop is ready', true, now() - interval '25 days'),
    (v_student5_id, v_workshop4_id::text, 'Arduino Projects Workshop', 'workshop', 'certificate_issued', 'Your certificate for Arduino Projects Workshop is ready', true, now() - interval '25 days'),
    -- Course updates
    (v_student1_id, v_cs_course3_id::text, 'Data Structures in Python', 'course', 'course_update', 'New course available: Data Structures in Python', false, now() - interval '5 days'),
    (v_student2_id, v_ee_course2_id::text, 'Digital Signal Processing', 'course', 'course_update', 'Digital Signal Processing course is now open for enrollment', false, now() - interval '4 days');
  
  raise notice 'Enhanced demo data setup completed successfully!';
end;
$$;

-- Instructions for running this setup
comment on function setup_enhanced_demo_data() is 
'Enhanced demo data setup function. 

Prerequisites:
1. Create these auth users in Supabase Auth Dashboard (all with password Test123!):
   - super@admin.com
   - cs-admin@test.com
   - ee-admin@test.com
   - me-admin@test.com
   - cs-instructor@test.com
   - ee-instructor@test.com
   - me-instructor@test.com
   - student1@test.com
   - student2@test.com
   - student3@test.com
   - student4@test.com
   - student5@test.com
   - student6@test.com

2. Run this function:
   select setup_enhanced_demo_data();

3. Verify with:
   select 
     d.name as department,
     d.code,
     count(distinct p.id) filter (where ur.role = ''department_admin'') as admins,
     count(distinct p.id) filter (where ur.role = ''instructor'') as instructors,
     count(distinct p.id) filter (where ur.role = ''student'') as students,
     count(distinct c.id) as courses,
     count(distinct w.id) as workshops
   from public.departments d
   left join public.profiles p on p.department_id = d.id
   left join public.user_roles ur on ur.user_id = p.id
   left join public.courses c on c.department_id = d.id
   left join public.workshops w on w.department_id = d.id
   group by d.id, d.name, d.code
   order by d.name;
';
