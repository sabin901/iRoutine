BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
-- Abort on existing mismatched ownership rather than silently changing user data.
CREATE UNIQUE INDEX IF NOT EXISTS activities_id_user_id_key ON public.activities(id, user_id);
CREATE UNIQUE INDEX IF NOT EXISTS tasks_id_user_id_key ON public.tasks(id, user_id);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'interruptions_activity_owner_fk') THEN
    ALTER TABLE public.interruptions ADD CONSTRAINT interruptions_activity_owner_fk
      FOREIGN KEY (activity_id, user_id) REFERENCES public.activities(id, user_id) ON DELETE SET NULL (activity_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'activities_task_owner_fk') THEN
    ALTER TABLE public.activities ADD CONSTRAINT activities_task_owner_fk
      FOREIGN KEY (task_id, user_id) REFERENCES public.tasks(id, user_id) ON DELETE SET NULL (task_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tasks_parent_owner_fk') THEN
    ALTER TABLE public.tasks ADD CONSTRAINT tasks_parent_owner_fk
      FOREIGN KEY (parent_task_id, user_id) REFERENCES public.tasks(id, user_id) ON DELETE SET NULL (parent_task_id);
  END IF;
END $$;
COMMIT;
