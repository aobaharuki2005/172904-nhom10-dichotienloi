CREATE INDEX ix_media_ready_food ON media.objects(target_id, completed_at DESC, id DESC)
WHERE purpose = 'food' AND status = 'ready';
