INSERT INTO meridian.research_runs
    (id, workspace_id, owner_id, question, source_mode, source_documents, plan, model)
VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
RETURNING *;
