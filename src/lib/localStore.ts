import * as SQLite from "expo-sqlite";

export type LocalMessage = {
  id: number;
  content: string;
  created_at: string;
  role: "user" | "assistant";
  owner_id: string;
  metadata: string | null;
};

let database: Promise<SQLite.SQLiteDatabase> | null = null;

async function db() {
  if (!database) {
    database = SQLite.openDatabaseAsync("plan.db").then(async (value) => {
      await value.execAsync(
        "PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS local_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, created_at TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user', owner_id TEXT NOT NULL DEFAULT 'local', metadata TEXT);",
      );
      const columns = await value.getAllAsync<{ name: string }>(
        "PRAGMA table_info(local_messages)",
      );
      if (!columns.some((column) => column.name === "role")) {
        await value.execAsync(
          "ALTER TABLE local_messages ADD COLUMN role TEXT NOT NULL DEFAULT 'user'",
        );
      }
      if (!columns.some((column) => column.name === "metadata")) {
        await value.execAsync("ALTER TABLE local_messages ADD COLUMN metadata TEXT");
      }
      if (!columns.some((column) => column.name === "owner_id")) {
        await value.execAsync(
          "ALTER TABLE local_messages ADD COLUMN owner_id TEXT NOT NULL DEFAULT 'local'",
        );
      }
      return value;
    });
  }
  return database;
}

export async function listLocalMessages(ownerId: string): Promise<LocalMessage[]> {
  const connection = await db();
  return connection.getAllAsync<LocalMessage>(
    "SELECT id, content, created_at, role, owner_id, metadata FROM local_messages WHERE owner_id = ? ORDER BY id ASC LIMIT 200",
    ownerId,
  );
}

export async function saveLocalMessage(
  content: string,
  role: "user" | "assistant",
  ownerId: string,
  metadata?: unknown,
): Promise<LocalMessage> {
  const connection = await db();
  const created_at = new Date().toISOString();
  const result = await connection.runAsync(
    "INSERT INTO local_messages (content, created_at, role, owner_id, metadata) VALUES (?, ?, ?, ?, ?)",
    content,
    created_at,
    role,
    ownerId,
    metadata == null ? null : JSON.stringify(metadata),
  );
  return { id: result.lastInsertRowId, content, created_at, role, owner_id: ownerId, metadata: metadata == null ? null : JSON.stringify(metadata) };
}

export async function updateLocalMessageMetadata(
  id: number,
  metadata: unknown,
): Promise<void> {
  const connection = await db();
  await connection.runAsync(
    "UPDATE local_messages SET metadata = ? WHERE id = ?",
    JSON.stringify(metadata),
    id,
  );
}
