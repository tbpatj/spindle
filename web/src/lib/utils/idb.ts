/**
 * Tiny key-value store on IndexedDB, for data too big for localStorage
 * (e.g. the whole liked library). Every call is best-effort: private mode or
 * blocked storage just means nothing is cached.
 */
export const IDB_NAME = 'spindle';
const STORE = 'kv';

let db: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
	db ??= new Promise((resolve, reject) => {
		const req = indexedDB.open(IDB_NAME, 1);
		req.onupgradeneeded = () => req.result.createObjectStore(STORE);
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
	db.catch(() => (db = null));
	return db;
}

function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<T> {
	return open().then(
		(d) =>
			new Promise<T>((resolve, reject) => {
				const req = op(d.transaction(STORE, mode).objectStore(STORE));
				req.onsuccess = () => resolve(req.result as T);
				req.onerror = () => reject(req.error);
			})
	);
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
	try {
		return await run<T | undefined>('readonly', (s) => s.get(key));
	} catch {
		return undefined;
	}
}

export async function idbSet(key: string, value: unknown): Promise<void> {
	try {
		await run('readwrite', (s) => s.put(value, key));
	} catch {
		// Not cached; the next session scans again.
	}
}

export async function idbDelete(key: string): Promise<void> {
	try {
		await run('readwrite', (s) => s.delete(key));
	} catch {
		// Best-effort.
	}
}

export async function idbKeys(): Promise<string[]> {
	try {
		const keys = await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys());
		return keys.filter((k): k is string => typeof k === 'string');
	} catch {
		return [];
	}
}
