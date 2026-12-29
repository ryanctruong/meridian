INSERT INTO meridian.users (clerk_user_id)
VALUES (%s)
ON CONFLICT (clerk_user_id) DO NOTHING;
