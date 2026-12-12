-- M0A: analytics isolation, correct daily aggregates, habit ownership.
-- Existing iRoutine schema; PostgreSQL 15+. Does not delete or rewrite user data.
-- Run as database owner. Entire migration rolls back on any failure.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
DO $$
BEGIN
    IF current_setting('server_version_num')::integer < 150000 THEN
        RAISE EXCEPTION 'This migration requires PostgreSQL 15 or newer';
    END IF;
END $$;

-- Prevent writes between the ownership preflight and constraint creation.
LOCK TABLE public.habits, public.habit_logs IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.habit_logs l
        JOIN public.habits h ON h.id = l.habit_id
        WHERE l.user_id <> h.user_id
    ) THEN
        RAISE EXCEPTION 'Found cross-owner habit logs; review and repair ownership before retrying';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.habits'::regclass AND conname = 'habits_id_user_id_key'
    ) THEN
        ALTER TABLE public.habits ADD CONSTRAINT habits_id_user_id_key UNIQUE (id, user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.habit_logs'::regclass AND conname = 'habit_logs_habit_owner_fkey'
    ) THEN
        ALTER TABLE public.habit_logs ADD CONSTRAINT habit_logs_habit_owner_fkey
            FOREIGN KEY (habit_id, user_id) REFERENCES public.habits (id, user_id) ON DELETE CASCADE;
    END IF;
END $$;

CREATE OR REPLACE VIEW public.time_money_correlation WITH (security_invoker = true) AS
WITH activity_totals AS (
    SELECT user_id, DATE(start_time) AS date, COUNT(*) AS activity_count,
        SUM(EXTRACT(EPOCH FROM (end_time - start_time))/3600) AS total_hours
    FROM public.activities
    GROUP BY user_id, DATE(start_time)
), interruption_totals AS (
    SELECT user_id, DATE(time) AS date, COUNT(*) AS interruption_count
    FROM public.interruptions
    GROUP BY user_id, DATE(time)
), transaction_totals AS (
    SELECT user_id, date,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS daily_expenses,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS daily_income
    FROM public.transactions
    GROUP BY user_id, date
)
SELECT
    a.user_id,
    a.date,
    a.activity_count,
    a.total_hours,
    COALESCE(i.interruption_count, 0::bigint) AS interruption_count,
    COALESCE(t.daily_expenses, 0) AS daily_expenses,
    COALESCE(t.daily_income, 0) AS daily_income
FROM activity_totals a
LEFT JOIN interruption_totals i ON i.user_id = a.user_id AND i.date = a.date
LEFT JOIN transaction_totals t ON t.user_id = a.user_id AND t.date = a.date;

CREATE OR REPLACE VIEW public.energy_spending_correlation WITH (security_invoker = true) AS
SELECT
    e.user_id,
    e.date,
    e.energy_level,
    e.stress_level,
    COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) as daily_expenses,
    COUNT(CASE WHEN t.type = 'expense' THEN 1 END) as expense_count
FROM public.energy_logs e
LEFT JOIN public.transactions t ON t.user_id = e.user_id AND t.date = e.date
GROUP BY e.user_id, e.date, e.energy_level, e.stress_level;

CREATE OR REPLACE VIEW public.interruption_task_correlation WITH (security_invoker = true) AS
SELECT
    t.user_id,
    DATE(t.due_date) as task_date,
    COUNT(DISTINCT t.id) as total_tasks,
    COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tasks,
    COUNT(DISTINCT i.id) as interruption_count,
    ROUND(COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END)::numeric / NULLIF(COUNT(DISTINCT t.id), 0) * 100, 1) as completion_rate
FROM public.tasks t
LEFT JOIN public.interruptions i ON i.user_id = t.user_id AND DATE(i.time) = DATE(t.due_date)
WHERE t.due_date IS NOT NULL
GROUP BY t.user_id, DATE(t.due_date);


COMMIT;
