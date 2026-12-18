DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'kenstore_workspace_state'
  ) THEN
    ALTER PUBLICATION supabase_realtime
      ADD TABLE public.kenstore_workspace_state;
  END IF;
END
$$;
