/* EBLA AI - Local Database Foundation
   Local-first storage using IndexedDB.
   Legacy localStorage data is preserved during migration.
*/

const DB_NAME = "ebla-ai-local";
const DB_VERSION = 1;

export const STORES = {
  projects: "projects",
  tasks: "tasks",
  decisions: "decisions",
  approvals: "approvals",
  reports: "reports",
  audit: "audit",
  settings: "settings"
};

let databasePromise;

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionToPromise(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export function openDatabase() {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      Object.values(STORES).forEach(name => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, {
            keyPath: name === "settings" ? "key" : "id"
          });
        }
      });
    };

    request.onsuccess = () => {
      const db = request.result;

      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };

      resolve(db);
    };

    request.onerror = () => {
      databasePromise = null;
      reject(request.error);
    };
  });

  return databasePromise;
}

function createId(prefix) {
  return prefix + "_" +
    (crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now() + "_" + Math.random().toString(36).slice(2));
}

export async function getAll(storeName) {
  if (!Object.values(STORES).includes(storeName)) {
    throw new Error("Unknown data store");
  }

  const db = await openDatabase();
  const tx = db.transaction(storeName, "readonly");
  const result = await requestToPromise(
    tx.objectStore(storeName).getAll()
  );

  await transactionToPromise(tx);
  return result;
}

export async function getRecord(storeName, id) {
  const db = await openDatabase();
  const tx = db.transaction(storeName, "readonly");
  const result = await requestToPromise(
    tx.objectStore(storeName).get(id)
  );

  await transactionToPromise(tx);
  return result || null;
}

export async function saveRecord(storeName, record) {
  if (!Object.values(STORES).includes(storeName) ||
      storeName === "settings") {
    throw new Error("Invalid data store");
  }

  if (!record || typeof record !== "object") {
    throw new Error("Invalid record");
  }

  const db = await openDatabase();
  const now = new Date().toISOString();

  const savedRecord = {
    ...record,
    id: record.id || createId(storeName),
    createdAt: record.createdAt || now,
    updatedAt: now
  };

  const tx = db.transaction(storeName, "readwrite");
  tx.objectStore(storeName).put(savedRecord);

  await transactionToPromise(tx);
  return savedRecord;
}

export async function deleteRecord(storeName, id) {
  if (!Object.values(STORES).includes(storeName) ||
      storeName === "settings") {
    throw new Error("Invalid data store");
  }

  const db = await openDatabase();
  const tx = db.transaction(storeName, "readwrite");

  tx.objectStore(storeName).delete(id);
  await transactionToPromise(tx);
}

export async function getSetting(key) {
  const db = await openDatabase();
  const tx = db.transaction("settings", "readonly");

  const result = await requestToPromise(
    tx.objectStore("settings").get(key)
  );

  await transactionToPromise(tx);
  return result ? result.value : null;
}

export async function setSetting(key, value) {
  const db = await openDatabase();
  const tx = db.transaction("settings", "readwrite");

  tx.objectStore("settings").put({
    key,
    value,
    updatedAt: new Date().toISOString()
  });

  await transactionToPromise(tx);
}

export async function migrateLegacyData() {
  const marker = "legacyLocalStorageImported";

  if (await getSetting(marker)) {
    return {
      imported: false,
      reason: "already-imported"
    };
  }

  const legacy = {};

  for (const name of ["projects", "tasks", "decisions"]) {
    let parsed;

    try {
      parsed = JSON.parse(
        localStorage.getItem("ebla_" + name) || "[]"
      );
    } catch {
      throw new Error(
        "تعذر قراءة البيانات القديمة: " + name
      );
    }

    if (!Array.isArray(parsed)) {
      throw new Error("تنسيق البيانات القديمة غير صحيح: " + name);
    }

    legacy[name] = parsed;
  }

  const db = await openDatabase();
  const existing = {};

  for (const name of ["projects", "tasks", "decisions"]) {
    const tx = db.transaction(name, "readonly");
    existing[name] = await requestToPromise(
      tx.objectStore(name).count()
    );
    await transactionToPromise(tx);
  }

  const tx = db.transaction(
    ["projects", "tasks", "decisions", "settings"],
    "readwrite"
  );

  for (const name of ["projects", "tasks", "decisions"]) {
    if (existing[name] === 0) {
      legacy[name].forEach((item, index) => {
        const now = new Date().toISOString();

        tx.objectStore(name).put({
          ...item,
          id: item.id || "legacy-" + name + "-" + index,
          createdAt: item.createdAt || now,
          updatedAt: now,
          migratedFrom: "localStorage"
        });
      });
    }
  }

  tx.objectStore("settings").put({
    key: marker,
    value: true,
    updatedAt: new Date().toISOString()
  });

  await transactionToPromise(tx);

  return {
    imported: true,
    preservedLegacyCopy: true
  };
}
