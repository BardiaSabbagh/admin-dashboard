import { DB_VERSION, generateSeed, type Database } from './seed';
import { env } from '@/services/api/env';
import { ApiError } from '@/services/api/errors';

export { ApiError };

const STORAGE_KEY = 'cad-db-v1';

let db: Database | null = null;

function readStorage(): Database | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Database;
    return parsed.version === DB_VERSION ? parsed : null;
  } catch {
    return null;
  }
}

function writeStorage(data: Database) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    // Quota exceeded or storage disabled: keep working in memory.
    console.warn('[mock-db] Could not persist data', error);
  }
}

/** Returns the in-memory database, loading it from localStorage or seeding it on first use. */
export function getDb(): Database {
  if (db) return db;
  db = readStorage();
  if (!db) {
    db = generateSeed(new Date());
    writeStorage(db);
  }
  return db;
}

/** Applies a mutation and persists the result. */
export function mutateDb<T>(fn: (data: Database) => T): T {
  const data = getDb();
  const result = fn(data);
  writeStorage(data);
  return result;
}

/** Discards all local changes and regenerates the demo dataset. */
export function resetDb(anchor: Date = new Date()) {
  db = generateSeed(anchor);
  writeStorage(db);
  return db;
}

/** Test helper: replace the database with a given dataset (not persisted). */
export function setDbForTesting(data: Database) {
  db = data;
}

// ---------- Simulated network ----------

let simulateErrors = false;
export function setSimulateErrors(value: boolean) {
  simulateErrors = value;
}
export function getSimulateErrors() {
  return simulateErrors;
}

/** Wraps a mock handler with simulated latency and optional failure. Returns deep copies. */
export async function respond<T>(handler: () => T, latency = env.mockLatencyMs): Promise<T> {
  await new Promise((r) => setTimeout(r, latency));
  if (simulateErrors) throw new ApiError('Simulated network error. Disable "Simulate API errors" in Settings.', 503);
  const result = handler();
  return result === undefined ? result : (structuredClone(result) as T);
}

export function notFound(entity: string, id: string): never {
  throw new ApiError(`${entity} "${id}" was not found.`, 404);
}
