import type { StateStorage } from "zustand/middleware";

import { reportError } from "@/lib/report-error";

/**
 * A Zustand `persist` storage backed by IndexedDB, for state that must survive reloads,
 * closed tabs and full disks better than localStorage does (e.g. unsent kiosk orders).
 * Zero dependencies; one key-value object store.
 *
 *   persist(creator, { name: "orders", storage: createJSONStorage(() => createIdbStorage()) })
 *
 * Falls back to memory when IndexedDB is unavailable (private mode in some browsers,
 * prerendering), so the app keeps working, without persistence.
 */

const DEFAULT_DB = "sandrone";
const STORE = "keyval";

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function createIdbStorage(databaseName: string = DEFAULT_DB): StateStorage {
  let database: Promise<IDBDatabase> | undefined;
  const memory = new Map<string, string>();

  function open(): Promise<IDBDatabase> | undefined {
    if (typeof indexedDB === "undefined") return undefined;
    database ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error: unknown) => {
      database = undefined;
      throw error;
    });
    return database;
  }

  async function run<T>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T | undefined> {
    const opening = open();
    if (!opening) return undefined;
    const db = await opening;
    return promisify(action(db.transaction(STORE, mode).objectStore(STORE)));
  }

  return {
    async getItem(name) {
      try {
        const value = await run<unknown>("readonly", (store) => store.get(name));
        if (value !== undefined) return typeof value === "string" ? value : null;
      } catch (error) {
        reportError(error, { source: "idb-storage", action: "read", key: name });
      }
      return memory.get(name) ?? null;
    },
    async setItem(name, value) {
      memory.set(name, value);
      try {
        await run("readwrite", (store) => store.put(value, name));
      } catch (error) {
        reportError(error, { source: "idb-storage", action: "write", key: name });
      }
    },
    async removeItem(name) {
      memory.delete(name);
      try {
        await run("readwrite", (store) => store.delete(name));
      } catch (error) {
        reportError(error, { source: "idb-storage", action: "delete", key: name });
      }
    },
  };
}
