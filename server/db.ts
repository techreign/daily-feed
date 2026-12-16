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
  `);
  // Databases made before ip hashes were kept: add the column, then the index that uses it.
  for (const table of ['posts', 'reports']) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === 'ip_hash')) db.exec(`ALTER TABLE ${table} ADD COLUMN ip_hash TEXT NOT NULL DEFAULT ''`);
  }
  db.exec(`
    CREATE INDEX IF NOT EXISTS posts_ip ON posts (ip_hash, created_at);
    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url_key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      guest_id TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'new',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS submission_log (ip_hash TEXT NOT NULL, created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS submission_log_ip ON submission_log (ip_hash, created_at);
  `);
  return db;
}
