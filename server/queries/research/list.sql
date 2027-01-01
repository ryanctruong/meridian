SELECT id, owner_id, workspace_id, question, source_mode, source_documents, plan, status,
       revision, model, created_at, updated_at, approved_at, execution_status, execution_id,
       attempts, progress_step, progress_message, execution_error, started_at, finished_at
FROM meridian.research_runs
WHERE workspace_id = %s AND owner_id = %s
ORDER BY updated_at DESC, id
LIMIT 50;
