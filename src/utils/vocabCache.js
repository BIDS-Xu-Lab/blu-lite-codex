import { openDB } from 'idb'

const DB_NAME = 'blu-lite-vocab'

function storeNameFor(vocabName, user = false) {
  return `${user ? 'vocab-user' : 'vocab-sys'}-${vocabName}`
}

export async function openVocabDb() {
  return openDB(DB_NAME)
}

export async function ensureStore(vocabName, user = false) {
  let db = await openVocabDb()
  const name = storeNameFor(vocabName, user)
  if (db.objectStoreNames.contains(name)) return { db, store: name }

  const oldVersion = db.version
  db.close()
  db = await openDB(DB_NAME, oldVersion + 1, {
    upgrade(upgradeDb) {
      if (!upgradeDb.objectStoreNames.contains(name)) {
        upgradeDb.createObjectStore(name, { keyPath: 'id', autoIncrement: true })
      }
    },
  })

  return { db, store: name }
}

export async function clearStore(vocabName, user = false) {
  const { db, store } = await ensureStore(vocabName, user)
  const tx = db.transaction(store, 'readwrite')
  await tx.objectStore(store).clear()
  await tx.done
}

export async function countStore(vocabName, user = false) {
  const { db, store } = await ensureStore(vocabName, user)
  const tx = db.transaction(store, 'readonly')
  const count = await tx.objectStore(store).count()
  await tx.done
  return count
}

export async function putMany(vocabName, rows, user = false) {
  const { db, store } = await ensureStore(vocabName, user)
  const tx = db.transaction(store, 'readwrite')
  const os = tx.objectStore(store)
  for (const row of rows) {
    await os.put(row)
  }
  await tx.done
}

export async function getAllRows(vocabName, user = false) {
  const { db, store } = await ensureStore(vocabName, user)
  const tx = db.transaction(store, 'readonly')
  const rows = await tx.objectStore(store).getAll()
  await tx.done
  return rows
}

export async function listAllStores() {
  const db = await openVocabDb()
  const names = [...db.objectStoreNames]
  return names
}
