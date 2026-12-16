import { DatabaseSync } from 'node:sqlite';

export type Db = DatabaseSync;

export function openDb(path: string): Db {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL,
      thread_key TEXT NOT NULL,
      parent_id INTEGER,
      guest_id TEXT NOT NULL,
      ip_hash TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      body TEXT NOT NULL,
      result TEXT,
      hidden INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS posts_thread ON posts (game_id, thread_key);
    CREATE INDEX IF NOT EXISTS posts_guest ON posts (guest_id, created_at);
    CREATE TABLE IF NOT EXISTS likes (post_id INTEGER NOT NULL, guest_id TEXT NOT NULL, PRIMARY KEY (post_id, guest_id));
    CREATE TABLE IF NOT EXISTS reports (post_id INTEGER NOT NULL, guest_id TEXT NOT NULL, ip_hash TEXT NOT NULL DEFAULT '', PRIMARY KEY (post_id, guest_id));
    CREATE INDEX IF NOT EXISTS posts_ip ON posts (ip_hash, created_at);
  `);
  return db;
}
