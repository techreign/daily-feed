import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from '../server/db';

describe('openDb', () => {
  it('upgrades a database made before posts and reports kept ip hashes', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'df-')), 'old.db');
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE posts (id INTEGER PRIMARY KEY AUTOINCREMENT, game_id TEXT NOT NULL, thread_key TEXT NOT NULL, parent_id INTEGER,
      guest_id TEXT NOT NULL, name TEXT NOT NULL, body TEXT NOT NULL, result TEXT, hidden INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
      CREATE TABLE reports (post_id INTEGER NOT NULL, guest_id TEXT NOT NULL, PRIMARY KEY (post_id, guest_id));
      INSERT INTO posts (game_id, thread_key, guest_id, name, body, created_at) VALUES ('framed', '2026-12-01', 'g', 'pat', 'hi', 1);`);
    old.close();
    const db = openDb(path);
    const row = db.prepare('SELECT name, ip_hash FROM posts').get() as any;
    expect(row).toEqual({ name: 'pat', ip_hash: '' });
    expect(() => db.prepare('SELECT ip_hash FROM reports').all()).not.toThrow();
  });
});
