import pathlib
import sqlite3
import unittest

SCHEMA = pathlib.Path(__file__).resolve().parents[1] / 'worker/migrations/0001_content.sql'


class ContentSchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.execute('PRAGMA foreign_keys = ON')
        self.db.executescript(SCHEMA.read_text())

    def tearDown(self):
        self.db.close()

    def test_drafts_and_published_versions_are_distinct(self):
        self.db.execute("INSERT INTO content_documents (id, kind, draft_json, updated_at) VALUES (?, ?, ?, ?)", ('n1', 'notice', '{"title":"Draft"}', '2026-11-25'))
        draft, published = self.db.execute('SELECT draft_json, published_json FROM content_documents').fetchone()
        self.assertEqual(draft, '{"title":"Draft"}')
        self.assertIsNone(published)
        self.db.execute("UPDATE content_documents SET published_json = draft_json, revision = revision + 1 WHERE id = ?", ('n1',))
        self.assertEqual(self.db.execute('SELECT revision FROM content_documents').fetchone()[0], 1)

    def test_invalid_documents_are_rejected(self):
        sql = 'INSERT INTO content_documents (id, kind, draft_json, updated_at) VALUES (?, ?, ?, ?)'
        for params in [('x', 'teacher', 'invalid', 'now'), ('x', 'user', '{}', 'now'), ('x', 'page', '{"x":"' + 'a' * 131072 + '"}', 'now')]:
            with self.assertRaises(sqlite3.IntegrityError):
                self.db.execute(sql, params)

    def test_revision_requires_existing_document_and_is_unique(self):
        insert = 'INSERT INTO content_revisions VALUES (?, ?, ?, ?)'
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(insert, ('missing', 0, '{}', 'now'))
        self.db.execute("INSERT INTO content_documents (id, kind, draft_json, updated_at) VALUES ('n1', 'notice', '{}', 'now')")
        self.db.execute(insert, ('n1', 0, '{}', 'now'))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(insert, ('n1', 0, '{}', 'now'))
        self.db.execute("DELETE FROM content_documents WHERE id = 'n1'")
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM content_revisions').fetchone()[0], 0)


if __name__ == '__main__':
    unittest.main()
