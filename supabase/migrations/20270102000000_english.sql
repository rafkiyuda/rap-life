-- rap-life: menu English. Pelajaran grammar harian (urut dari dasar), catatan latihan, dan streak.
-- Aman dijalanin ulang.

-- Pelajaran: sama buat semua user, isinya di bawah. User cuma bisa baca.
create table if not exists public.english_lessons (
  day_no     int primary key,      -- urutan belajar, 1 = paling dasar
  title      text not null,        -- nama pola, misal 'Present simple'
  formula    text not null,        -- rumus singkat
  explain    text not null,        -- penjelasan singkat dalam bahasa Inggris
  hint_id    text,                 -- petunjuk singkat dalam bahasa Indonesia
  examples   text[] not null default '{}',
  mistake    text,                 -- salah yang sering kejadian
  prompt     text not null         -- bahan ngobrol 10 menit
);

alter table public.english_lessons enable row level security;
drop policy if exists "read for signed in" on public.english_lessons;
create policy "read for signed in" on public.english_lessons for select to authenticated using (true);
grant select on public.english_lessons to authenticated;
revoke all on public.english_lessons from anon;

-- Catatan latihan: satu baris per sesi.
create table if not exists public.english_logs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  practiced_on date not null default current_date,
  lesson_day   int references public.english_lessons (day_no) on delete set null,
  minutes      int not null default 15 check (minutes > 0 and minutes <= 600),
  feeling      text check (feeling in ('susah', 'oke', 'lancar')),
  notes        text,
  created_at   timestamptz not null default now()
);

create index if not exists english_logs_user_day on public.english_logs (user_id, practiced_on);

alter table public.english_logs enable row level security;
drop policy if exists "owner only" on public.english_logs;
create policy "owner only" on public.english_logs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.english_logs to authenticated;
revoke all on public.english_logs from anon;

-- Target belajar (misal: jawab pertanyaan pitch 2 menit tanpa catatan) dan tanggalnya.
alter table public.settings add column if not exists english_goal text;
alter table public.settings add column if not exists english_goal_date date;
alter table public.settings add column if not exists english_daily_minutes int default 15;

-- Isi pelajaran. Fokus: ngomong buat kerja dan pitch lomba.
insert into public.english_lessons (day_no, title, formula, explain, hint_id, examples, mistake, prompt) values
(1, 'Present simple', 'I / you / we / they + verb · he / she / it + verb-s',
 'Use it for facts, habits and what something does. Add -s after he, she or it.',
 'Buat fakta dan kebiasaan. Subjek he/she/it, kata kerjanya pakai -s.',
 array['I work as a system analyst.', 'Our app helps students find a mentor.', 'She leads the design team.'],
 'She work here. → She works here.',
 'Describe your job and what your business idea does, in 5 sentences.'),
(2, 'To be: am / is / are', 'I am · he / she / it is · you / we / they are',
 'Use be before a noun, an adjective or a place. Do not add another verb after it.',
 'Dipakai sebelum kata benda, kata sifat, atau tempat. Jangan ditambah kata kerja lagi.',
 array['I am a student at Binus.', 'Our product is affordable.', 'The team is in Jakarta.'],
 'I am work at a consulting company. → I work at a consulting company.',
 'Introduce yourself: name, study, job, and one thing you are proud of.'),
(3, 'Present continuous', 'am / is / are + verb-ing',
 'Use it for things happening now or around this time.',
 'Buat hal yang lagi berlangsung sekarang atau belakangan ini.',
 array['I am working on a new feature.', 'We are testing the price with a survey.', 'More people are buying online.'],
 'I working on it. → I am working on it.',
 'Talk about what you are working on this week, at work and for your competitions.'),
(4, 'Past simple (regular)', 'verb + -ed',
 'Use it for finished actions at a time in the past. Time words: yesterday, last week, in 2026.',
 'Buat kejadian yang udah selesai di masa lalu. Kata kerja ditambah -ed.',
 array['We launched the first version last month.', 'I presented our idea to the judges.', 'They asked about our costs.'],
 'Yesterday I present the idea. → Yesterday I presented the idea.',
 'Tell the story of your last competition: what you prepared and what happened.'),
(5, 'Past simple (irregular)', 'go → went · make → made · build → built · win → won',
 'Many common verbs change form in the past. Learn them in small groups.',
 'Banyak kata kerja umum bentuk lampaunya beda, bukan -ed. Hafalin sedikit-sedikit.',
 array['We built the app in two weeks.', 'Our team won first place.', 'I went to the office on Friday.'],
 'We winned first place. → We won first place.',
 'Talk about a project you built and an award you won.'),
(6, 'Questions with do / does / did', 'Do / Does / Did + subject + verb?',
 'Put do, does or did before the subject. The main verb goes back to its base form.',
 'Taruh do/does/did di depan subjek. Kata kerjanya balik ke bentuk dasar.',
 array['Do you have any customers yet?', 'How does your app make money?', 'Did you test it with real users?'],
 'How your app makes money? → How does your app make money?',
 'Ask Claude 5 questions a judge might ask you, then answer them.'),
(7, 'Future: will and going to', 'will + verb · am / is / are going to + verb',
 'Use going to for plans you already made. Use will for promises and decisions you make now.',
 'Going to buat rencana yang udah diputusin. Will buat janji atau keputusan spontan.',
 array['We are going to launch on Shopee in March.', 'We will reach 1,000 users this year.', 'I will send the file tonight.'],
 'We will going to launch. → We are going to launch.',
 'Share your plan for the next 6 months of your business.'),
(8, 'Can / could', 'can / could + verb',
 'Use can for ability and possibility. Use could to be polite or to suggest.',
 'Can buat bisa/mampu. Could buat lebih sopan atau kasih saran.',
 array['Users can order in three clicks.', 'Could you repeat the question, please?', 'We could partner with campuses.'],
 'Users can to order. → Users can order.',
 'Explain what your product can do, and suggest two ideas with could.'),
(9, 'Present perfect', 'have / has + past participle',
 'Use it for experience or results up to now, when the exact time is not important.',
 'Buat pengalaman atau hasil sampai sekarang, waktunya nggak penting.',
 array['I have led more than 20 projects.', 'We have talked to 50 potential customers.', 'Have you ever pitched in English?'],
 'I have lead 20 projects. → I have led 20 projects.',
 'Talk about your experience: projects, awards, and things you have learned.'),
(10, 'Present perfect continuous', 'have / has been + verb-ing + for / since',
 'Use it for something that started in the past and is still going on. for + length, since + start.',
 'Buat hal yang mulai dulu dan masih jalan. For + lamanya, since + mulainya.',
 array['I have been working here for two years.', 'We have been building this since October.', 'She has been mentoring students since 2024.'],
 'I am working here since 2024. → I have been working here since 2024.',
 'Talk about how long you have been doing your job, your study and your business.'),
(11, 'Comparing: -er / more / the most', 'cheap → cheaper → the cheapest · more useful → the most useful',
 'Short adjectives take -er and -est. Long adjectives take more and the most. Use than to compare two things.',
 'Kata sifat pendek pakai -er/-est, yang panjang pakai more/the most. Bandingin dua hal pakai than.',
 array['Our service is cheaper than a studio.', 'It is more convenient for students.', 'This is the fastest way to get started.'],
 'It is more cheaper. → It is cheaper.',
 'Compare your product with two competitors.'),
(12, 'Articles: a / an / the', 'a + consonant sound · an + vowel sound · the = the one we both know',
 'Use a or an for one thing mentioned for the first time. Use the when the listener knows which one.',
 'A/an buat satu benda yang baru disebut. The kalau pendengar udah tahu yang mana.',
 array['We built an app for students.', 'The app has three main features.', 'I am a system analyst.'],
 'I am system analyst. → I am a system analyst.',
 'Describe your product step by step, watching a, an and the.'),
(13, 'Much / many / a lot of', 'many + countable · much + uncountable · a lot of + both',
 'Countable nouns can be counted (users, orders). Uncountable nouns cannot (money, time, feedback).',
 'Many buat yang bisa dihitung, much buat yang nggak bisa dihitung. A lot of buat dua-duanya.',
 array['We do not have much money yet.', 'How many users do you have?', 'We got a lot of feedback.'],
 'We got many feedbacks. → We got a lot of feedback.',
 'Talk about your numbers: users, orders, costs, time and feedback.'),
(14, 'Time words: in / on / at', 'in + month / year · on + day / date · at + time',
 'Use in for longer periods, on for days and dates, and at for clock times.',
 'In buat bulan/tahun, on buat hari/tanggal, at buat jam.',
 array['We started in 2026.', 'The final is on January 28.', 'The meeting is at 7.30 pm.'],
 'On 2026 / in Monday → in 2026 / on Monday',
 'Walk Claude through your timeline and schedule for this month.'),
(15, 'Linking ideas: because / so / but / however', 'reason → because · result → so · contrast → but / however',
 'Join short sentences so you sound natural. However usually starts a new sentence.',
 'Nyambungin kalimat biar lancar. However biasanya di awal kalimat baru.',
 array['We chose Shopee because our buyers are there.', 'Costs are low, so our price is fair.', 'The market is big. However, it is competitive.'],
 'Because the price is low. So many people buy. → Many people buy because the price is low.',
 'Explain three decisions in your business and the reason for each.'),
(16, 'Should / need to / have to', 'should + verb · need to / have to + verb',
 'Should is advice. Need to and have to mean it is necessary.',
 'Should buat saran. Need to/have to artinya harus.',
 array['Students should try it first.', 'We need to lower our costs.', 'You have to register before Friday.'],
 'We must to improve. → We need to improve.',
 'Talk about your next steps: what you need to do and what you should improve.'),
(17, 'First conditional', 'If + present, will + verb',
 'Use it for real possibilities in the future.',
 'Buat kemungkinan nyata di masa depan. Setelah if pakai present, bukan will.',
 array['If we win, we will invest in marketing.', 'If users like it, they will share it.', 'If the price is too high, we will test a cheaper one.'],
 'If we will win, … → If we win, …',
 'Answer: what will you do if you get funding? What if sales are slow?'),
(18, 'Passive voice', 'am / is / are / was / were + past participle',
 'Use it when the action matters more than who did it.',
 'Dipakai kalau yang penting kegiatannya, bukan siapa pelakunya.',
 array['Each photo is printed on demand.', 'The app was built with Next.js.', 'Orders are shipped within two days.'],
 'The app was build in 2026. → The app was built in 2026.',
 'Explain how your product is made and delivered.'),
(19, 'Who / which / that', 'person + who · thing + which / that',
 'Use them to add information about a noun without starting a new sentence.',
 'Nambahin info soal orang/benda tanpa bikin kalimat baru.',
 array['Our users are students who live far from home.', 'It is a service that saves time.', 'We have a mentor who works in banking.'],
 'Students which live far → students who live far',
 'Describe your target customers and your team.'),
(20, 'Pitch signposts', 'First, … · Next, … · Let me show you … · To sum up, …',
 'Signposts tell the judges where you are in your pitch. They also give you time to think.',
 'Kata penanda biar juri tahu kamu lagi di bagian mana, sekaligus kasih waktu mikir.',
 array['First, let me explain the problem.', 'Next, I will show you our solution.', 'To sum up, we make it easy and affordable.'],
 'Reading slides word by word instead of guiding the listener.',
 'Give your 2-minute pitch using at least four signposts.'),
(21, 'Handling tough questions', 'That is a good question. · Do you mean …? · Let me explain. · I am not sure, but …',
 'Buy time, check the question, then answer with one point and one example.',
 'Ulur waktu, pastiin maksud pertanyaannya, lalu jawab satu poin plus satu contoh.',
 array['Do you mean our costs or our price?', 'That is a good question. Let me explain.', 'I am not sure yet, but we plan to test it in March.'],
 'Answering in silence or saying "sorry, my English is bad".',
 'Ask Claude to play a strict judge and answer 5 tough questions in 2 minutes each.')
on conflict (day_no) do update set
  title = excluded.title, formula = excluded.formula, explain = excluded.explain, hint_id = excluded.hint_id,
  examples = excluded.examples, mistake = excluded.mistake, prompt = excluded.prompt;
