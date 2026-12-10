import * as SQLite from "expo-sqlite";
export type LocalMessage = { id:number; content:string; created_at:string };
let database: Promise<SQLite.SQLiteDatabase> | null = null;
async function db() {
 if (!database) database = SQLite.openDatabaseAsync("plan.db").then(async value => {
  await value.execAsync("PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS local_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, content TEXT NOT NULL, created_at TEXT NOT NULL);");
  return value;
 });
 return database;
}
export async function listLocalMessages(): Promise<LocalMessage[]> {
 const connection=await db();
 return connection.getAllAsync<LocalMessage>("SELECT id, content, created_at FROM local_messages ORDER BY id DESC LIMIT 100");
}
export async function saveLocalMessage(content:string): Promise<LocalMessage> {
 const connection=await db();
 const created_at=new Date().toISOString();
 const result=await connection.runAsync("INSERT INTO local_messages (content, created_at) VALUES (?, ?)",content,created_at);
 return {id:result.lastInsertRowId,content,created_at};
}
