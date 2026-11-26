-- PartUni seed data for the PA4 test environment (docs/database.md §7, SCRUM-46).
-- Run by hand ONCE after the first boot has created the tables (D12); Spring never runs this file.
--   Local: docker exec -i partuni-db psql -U partuni -d partuni -v ON_ERROR_STOP=1 < src/main/resources/db/seed.sql
--   Neon:  paste the whole file into the Neon SQL Editor and run it.
-- Idempotent: fixed UUIDs and ON CONFLICT DO NOTHING, so running it again changes nothing
-- (existing rows, including their deadlines, are kept as they are).
--
-- Accounts (password for all: Partuni@123):
--   student@partuni.test    STUDENT,   ACTIVE    (profile: Nguyen Van An)
--   recruiter@partuni.test  RECRUITER, ACTIVE    (company: Saigon Bean Coffee Co., complete)
--   suspended@partuni.test  STUDENT,   SUSPENDED (login returns 403)
-- Jobs (all owned by the recruiter's company):
--   5 open      PUBLISHED + VISIBLE, deadline now + 60 days (listed by GET /jobs)
--   1 closed    CLOSED
--   1 expired   PUBLISHED, deadline in the past
--   1 hidden    PUBLISHED + HIDDEN
-- No CVs or applications: the demo creates them through the app.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Accounts. gen_salt('bf', 10) gives a $2a$ BCrypt hash that Spring's BCryptPasswordEncoder accepts.
INSERT INTO account (account_id, email, password_hash, role, account_state, created_at) VALUES
    ('00000000-0000-4000-8000-000000000001', 'student@partuni.test',
     crypt('Partuni@123', gen_salt('bf', 10)), 'STUDENT', 'ACTIVE', now() - interval '30 days'),
    ('00000000-0000-4000-8000-000000000002', 'recruiter@partuni.test',
     crypt('Partuni@123', gen_salt('bf', 10)), 'RECRUITER', 'ACTIVE', now() - interval '30 days'),
    ('00000000-0000-4000-8000-000000000003', 'suspended@partuni.test',
     crypt('Partuni@123', gen_salt('bf', 10)), 'STUDENT', 'SUSPENDED', now() - interval '30 days')
ON CONFLICT DO NOTHING;

-- Student profiles (D8: every STUDENT account has one). Inserted only if the seeded account exists.
INSERT INTO student_profile (student_account_id, full_name, contact_email, phone, education, skills,
                             experience, availability)
SELECT v.id::uuid, v.full_name, v.contact_email, v.phone, v.education, v.skills, v.experience, v.availability
FROM (VALUES
    ('00000000-0000-4000-8000-000000000001', 'Nguyen Van An', 'student@partuni.test', '0901234567',
     'Year 3, Information Technology, Ho Chi Minh City University of Technology',
     'English (IELTS 6.5), Microsoft Excel, Customer service, Java',
     'Six months as a part-time barista at a local coffee shop',
     'Weekday evenings after 18:00 and all day on weekends'),
    ('00000000-0000-4000-8000-000000000003', 'Tran Thi Binh', 'suspended@partuni.test', NULL,
     NULL, NULL, NULL, NULL)
) AS v(id, full_name, contact_email, phone, education, skills, experience, availability)
WHERE EXISTS (SELECT 1 FROM account a WHERE a.account_id = v.id::uuid)
ON CONFLICT DO NOTHING;

-- The recruiter's company. Complete by the app's rule (A11): name, description, city non-blank,
-- valid contact email.
INSERT INTO company (company_id, recruiter_account_id, name, description, city, contact_email, website,
                     phone, industry)
SELECT '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000002',
       'Saigon Bean Coffee Co.',
       'A Vietnamese coffee chain with 12 stores in Ho Chi Minh City, Ha Noi and Da Nang. We hire students '
           || 'for flexible part-time shifts and run a paid internship programme every semester.',
       'Ho Chi Minh City', 'hr@saigonbean.test', 'https://saigonbean.test', '0909123456', 'Food and Beverage'
WHERE EXISTS (SELECT 1 FROM account a WHERE a.account_id = '00000000-0000-4000-8000-000000000002')
ON CONFLICT DO NOTHING;

-- Jobs. Every published job satisfies the publish rules (A12): title, description, at least one skill,
-- city, employment type, work arrangement, schedule, deadline; salary_min <= salary_max when both set.
INSERT INTO job_posting (job_id, company_id, title, description, requirements, city, employment_type,
                         work_arrangement, schedule, salary_min, salary_max, deadline_at, publication_state,
                         visibility, created_at, published_at)
SELECT v.job_id::uuid, '00000000-0000-4000-8000-000000000101'::uuid, v.title, v.description, v.requirements,
       v.city, v.employment_type, v.work_arrangement, v.schedule, v.salary_min, v.salary_max, v.deadline_at,
       v.publication_state, v.visibility, v.created_at, v.published_at
FROM (VALUES
    -- 1. Open: range salary, Ho Chi Minh City, part-time, on site.
    ('00000000-0000-4000-8000-000000000201', 'Part-time Barista (Weekend Shifts)',
     'Prepare espresso drinks and Vietnamese coffee, serve customers and keep the counter clean at our '
         || 'District 1 store. Full barista training is provided in the first week.',
     'Friendly attitude; able to work at least two weekend shifts; no experience needed.',
     'Ho Chi Minh City', 'PART_TIME', 'ON_SITE', 'Saturday and Sunday, 07:00-12:00 or 13:00-18:00',
     3000000::bigint, 5000000::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '10 days', now() - interval '10 days'),
    -- 2. Open: minimum salary only, Ha Noi, internship, hybrid.
    ('00000000-0000-4000-8000-000000000202', 'Marketing Intern',
     'Support the marketing team in Ha Noi with social media posts, store promotions and customer '
         || 'surveys. You will own one small campaign by the end of the internship.',
     'Marketing, business or communications student; good written English and Vietnamese.',
     'Ha Noi', 'INTERNSHIP', 'HYBRID', 'Monday to Friday, 20 hours per week; two days at the office',
     4000000::bigint, NULL::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '8 days', now() - interval '8 days'),
    -- 3. Open: maximum salary only, Da Nang, part-time, on site.
    ('00000000-0000-4000-8000-000000000203', 'Part-time Cashier',
     'Take orders, handle cash and card payments and help with stock counts at our Da Nang store near '
         || 'My Khe beach.',
     'Careful with money; basic English to serve tourists.',
     'Da Nang', 'PART_TIME', 'ON_SITE', 'Weekday evenings, 17:00-22:00, at least three shifts per week',
     NULL::bigint, 4500000::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '6 days', now() - interval '6 days'),
    -- 4. Open: no salary (negotiable), Ho Chi Minh City, internship, remote.
    ('00000000-0000-4000-8000-000000000204', 'Junior Data Analyst Intern',
     'Build weekly sales dashboards for the operations team and clean data from our point-of-sale '
         || 'system. Work remotely with a mentor and a weekly video call.',
     'Statistics, economics or IT student; comfortable with spreadsheets; SQL is a plus.',
     'Ho Chi Minh City', 'INTERNSHIP', 'REMOTE', 'Flexible, about 24 hours per week',
     NULL::bigint, NULL::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '4 days', now() - interval '4 days'),
    -- 5. Open: fixed salary (min = max), Ha Noi, part-time, on site.
    ('00000000-0000-4000-8000-000000000205', 'English-speaking Customer Service Assistant',
     'Welcome foreign customers at our Hoan Kiem store, explain the menu in English and handle '
         || 'feedback and online orders.',
     'Good spoken English (IELTS 6.0 or equivalent); friendly and patient.',
     'Ha Noi', 'PART_TIME', 'ON_SITE', 'Tuesday, Thursday and Saturday, 14:00-19:00',
     4000000::bigint, 4000000::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '2 days', now() - interval '2 days'),
    -- 6. CLOSED: still before its deadline, so the app shows "not accepting applications".
    ('00000000-0000-4000-8000-000000000206', 'Event Staff for Store Opening',
     'Help with the grand opening of our new Thu Duc store: greeting guests, handing out samples and '
         || 'setting up the venue.',
     'Available on the opening weekend; energetic and punctual.',
     'Ho Chi Minh City', 'PART_TIME', 'ON_SITE', 'One weekend, 08:00-17:00 on Saturday and Sunday',
     1500000::bigint, 2000000::bigint,
     date_trunc('minute', now() + interval '20 days'), 'CLOSED', 'VISIBLE',
     now() - interval '25 days', now() - interval '25 days'),
    -- 7. Expired: PUBLISHED, but the deadline has passed.
    ('00000000-0000-4000-8000-000000000207', 'Tet Holiday Sales Assistant',
     'Sell Tet gift boxes of coffee and tea at our Da Nang kiosk during the holiday season.',
     'Available during the Tet holiday; basic sales experience is a plus.',
     'Da Nang', 'PART_TIME', 'ON_SITE', 'Daily, 09:00-15:00 or 15:00-21:00',
     3500000::bigint, 6000000::bigint,
     date_trunc('minute', now() - interval '5 days'), 'PUBLISHED', 'VISIBLE',
     now() - interval '40 days', now() - interval '40 days'),
    -- 8. HIDDEN: PUBLISHED with a future deadline, but hidden by moderation (P2).
    ('00000000-0000-4000-8000-000000000208', 'Delivery Rider (Hidden)',
     'Deliver online orders from our Ha Noi stores to customers within 5 km.',
     'Own motorbike and a valid driving licence.',
     'Ha Noi', 'PART_TIME', 'ON_SITE', 'Lunch shift, 10:30-14:00, Monday to Friday',
     4000000::bigint, 6000000::bigint,
     date_trunc('minute', now() + interval '60 days'), 'PUBLISHED', 'HIDDEN',
     now() - interval '12 days', now() - interval '12 days')
) AS v(job_id, title, description, requirements, city, employment_type, work_arrangement, schedule,
       salary_min, salary_max, deadline_at, publication_state, visibility, created_at, published_at)
WHERE EXISTS (SELECT 1 FROM company c WHERE c.company_id = '00000000-0000-4000-8000-000000000101')
ON CONFLICT DO NOTHING;

-- Skill tags, in display order (position starts at 0, like JPA @OrderColumn).
INSERT INTO job_posting_skill (job_id, position, skill)
SELECT v.job_id::uuid, v.position, v.skill
FROM (VALUES
    ('00000000-0000-4000-8000-000000000201', 0, 'Customer service'),
    ('00000000-0000-4000-8000-000000000201', 1, 'Teamwork'),
    ('00000000-0000-4000-8000-000000000201', 2, 'Coffee'),
    ('00000000-0000-4000-8000-000000000202', 0, 'Social media'),
    ('00000000-0000-4000-8000-000000000202', 1, 'Copywriting'),
    ('00000000-0000-4000-8000-000000000202', 2, 'English'),
    ('00000000-0000-4000-8000-000000000203', 0, 'Cash handling'),
    ('00000000-0000-4000-8000-000000000203', 1, 'English'),
    ('00000000-0000-4000-8000-000000000204', 0, 'Microsoft Excel'),
    ('00000000-0000-4000-8000-000000000204', 1, 'SQL'),
    ('00000000-0000-4000-8000-000000000204', 2, 'Data analysis'),
    ('00000000-0000-4000-8000-000000000205', 0, 'English'),
    ('00000000-0000-4000-8000-000000000205', 1, 'Customer service'),
    ('00000000-0000-4000-8000-000000000206', 0, 'Event support'),
    ('00000000-0000-4000-8000-000000000206', 1, 'Communication'),
    ('00000000-0000-4000-8000-000000000207', 0, 'Sales'),
    ('00000000-0000-4000-8000-000000000207', 1, 'Customer service'),
    ('00000000-0000-4000-8000-000000000208', 0, 'Motorbike driving')
) AS v(job_id, position, skill)
WHERE EXISTS (SELECT 1 FROM job_posting j WHERE j.job_id = v.job_id::uuid)
ON CONFLICT DO NOTHING;

COMMIT;
