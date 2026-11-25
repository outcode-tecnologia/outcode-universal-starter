import { sql } from 'drizzle-orm';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres, { type Sql } from 'postgres';
import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;
export type DatabaseHealthStatus = 'connected' | 'unconfigured' | 'error';

let cachedClient: Sql | null = null;
let cachedDb: Database | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): Database | null {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    return null;
  }

  if (!cachedDb) {
    cachedClient = postgres(connectionString, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 5,
    });
    cachedDb = drizzle(cachedClient, { schema });
  }

  return cachedDb;
}

export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const db = getDb();
  if (!db) {
    return 'unconfigured';
  }

  try {
    await db.execute(sql`SELECT 1`);
    return 'connected';
  } catch {
    return 'error';
  }
}
