-- The existing hosted schema predates product feedback. Account export expects it.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
CREATE TABLE IF NOT EXISTS public.product_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    product_area TEXT NOT NULL DEFAULT 'overall'
        CHECK (product_area IN ('today', 'finances', 'planner', 'insights', 'settings', 'overall')),
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    message TEXT NOT NULL CHECK (char_length(message) BETWEEN 5 AND 2000),
    email TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_feedback_user_id ON public.product_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_product_feedback_created_at ON public.product_feedback(created_at DESC);
ALTER TABLE public.product_feedback ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users crud own product_feedback" ON public.product_feedback;
CREATE POLICY "Users crud own product_feedback" ON public.product_feedback
    FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
REVOKE ALL ON public.product_feedback FROM anon;
GRANT ALL ON public.product_feedback TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_feedback TO authenticated;
COMMIT;
