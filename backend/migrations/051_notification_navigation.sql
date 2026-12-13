ALTER TABLE notification.notifications
 ADD COLUMN space_id uuid,
 ADD COLUMN entity_id uuid;

UPDATE notification.notifications AS n
 SET space_id = j.space_id, entity_id = j.id
 FROM mealplan.ai_jobs AS j
 WHERE n.dedupe_key = 'ai.completed:' || j.id::text
   AND n.user_id = j.requested_by
   AND j.expires_at > now();
