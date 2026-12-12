BEGIN;
SET LOCAL lock_timeout = '5s';
CREATE TABLE IF NOT EXISTS public.decision_workspaces (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  revision bigint NOT NULL CHECK (revision > 0),
  state jsonb NOT NULL CHECK (jsonb_typeof(state) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.decision_workspace_history (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision bigint NOT NULL,
  state jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, revision)
);
CREATE TABLE IF NOT EXISTS public.decision_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision bigint NOT NULL,
  inputs jsonb NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.decision_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_workspace_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_receipts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS decision_workspace_read ON public.decision_workspaces;
CREATE POLICY decision_workspace_read ON public.decision_workspaces FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS decision_history_read ON public.decision_workspace_history;
CREATE POLICY decision_history_read ON public.decision_workspace_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS decision_receipt_read ON public.decision_receipts;
CREATE POLICY decision_receipt_read ON public.decision_receipts FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE ALL ON public.decision_workspaces, public.decision_workspace_history, public.decision_receipts FROM anon, authenticated;
GRANT SELECT ON public.decision_workspaces, public.decision_workspace_history, public.decision_receipts TO authenticated;
GRANT ALL ON public.decision_workspaces, public.decision_workspace_history, public.decision_receipts TO service_role;

-- Service-only boundary: API verifies identity and validates the full typed aggregate.
-- Compare-and-swap prevents silent overwrites and serializes revision/audit updates.
CREATE OR REPLACE FUNCTION public.save_decision_workspace(p_user uuid, p_revision bigint, p_state jsonb)
RETURNS bigint LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE next_revision bigint;
BEGIN
  IF octet_length(p_state::text) > 2000000 THEN RAISE EXCEPTION 'workspace too large'; END IF;
  IF p_revision = 0 THEN
    INSERT INTO public.decision_workspaces(user_id, revision, state) VALUES (p_user, 1, p_state)
      ON CONFLICT DO NOTHING RETURNING revision INTO next_revision;
  ELSE
    UPDATE public.decision_workspaces SET state = p_state, revision = revision + 1, updated_at = now()
      WHERE user_id = p_user AND revision = p_revision RETURNING revision INTO next_revision;
  END IF;
  IF next_revision IS NULL THEN RETURN NULL; END IF;
  INSERT INTO public.decision_workspace_history(user_id, revision, state) VALUES (p_user, next_revision, p_state);
  RETURN next_revision;
END $$;
REVOKE ALL ON FUNCTION public.save_decision_workspace(uuid, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_decision_workspace(uuid, bigint, jsonb) TO service_role;
COMMIT;
