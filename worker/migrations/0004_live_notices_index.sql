-- Keep the frequent public live-update query from scanning unrelated page,
-- teacher and routine documents. This does not change or delete any content.
CREATE INDEX content_published_notices_order
  ON content_documents(kind, published_at DESC, id DESC)
  WHERE published_json IS NOT NULL;
