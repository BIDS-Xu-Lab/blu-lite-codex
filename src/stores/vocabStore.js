import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { strFromU8, unzipSync } from 'fflate'
import { clearStore, countStore, getAllRows, listAllStores, putMany } from '../utils/vocabCache'

const INCLUDE_KEY = 'blu-lite-included-vocab'
const DEFAULT_INCLUDE = ['ICD10CM', 'LNC']

function parseTsv(tsv, vocabulary) {
  const [header, ...lines] = tsv.split(/\r?\n/).filter(Boolean)
  if (!header) return []
  const cols = header.split('\t')
  const idIdx = cols.indexOf('concept_id')
  const termsIdx = cols.indexOf('terms')
  const descIdx = cols.indexOf('description')

  return lines.map((line, i) => {
    const row = line.split('\t')
    return {
      uid: `${vocabulary}-${i}`,
      concept_id: row[idIdx] || '',
      terms: row[termsIdx] || '',
      description: row[descIdx] || '',
      vocabulary,
    }
  }).filter((x) => x.concept_id && x.terms)
}

function decodeZipTsv(buffer) {
  const files = unzipSync(new Uint8Array(buffer))
  const first = Object.keys(files).find((k) => k.endsWith('.tsv'))
  if (!first) return ''
  return strFromU8(files[first])
}

export const useVocabStore = defineStore('vocab', () => {
  const systemVocabNames = ref(typeof __BLU_DEFAULT_VOCABS__ !== 'undefined' ? __BLU_DEFAULT_VOCABS__ : [])
  const included = ref(JSON.parse(localStorage.getItem(INCLUDE_KEY) || 'null') || DEFAULT_INCLUDE)
  const indexing = ref(false)
  const indexReady = ref(false)
  const indexedCount = ref(0)
  const cacheStats = ref([])
  const userVocabulary = ref([])

  const worker = new Worker(new URL('../workers/vocabWorker.js', import.meta.url), { type: 'module' })
  const searchState = ref({ query: '', page: 1, total: 0, results: [] })

  worker.onmessage = (event) => {
    const { type, payload } = event.data
    if (type === 'ready') {
      indexing.value = false
      indexReady.value = true
      indexedCount.value = payload.size
    }
    if (type === 'searchResult') {
      searchState.value = {
        query: payload.query,
        page: payload.page,
        total: payload.total,
        results: payload.results,
      }
    }
  }

  const systemRows = computed(() => {
    return systemVocabNames.value.map((name) => ({
      name,
      included: included.value.includes(name),
      count: cacheStats.value.find((x) => x.name === name)?.count || 0,
    }))
  })

  const userRows = computed(() => userVocabulary.value.map((name) => ({
    name,
    count: cacheStats.value.find((x) => x.name === name)?.count || 0,
  })))

  function persistIncluded() {
    localStorage.setItem(INCLUDE_KEY, JSON.stringify(included.value))
  }

  async function refreshStats() {
    const names = await listAllStores()
    const stats = []

    for (const store of names) {
      const isUser = store.startsWith('vocab-user-')
      const isSys = store.startsWith('vocab-sys-')
      if (!isUser && !isSys) continue
      const name = store.replace('vocab-user-', '').replace('vocab-sys-', '')
      const count = await countStore(name, isUser)
      stats.push({ name, count, user: isUser })
    }

    cacheStats.value = stats.sort((a, b) => a.name.localeCompare(b.name))
    userVocabulary.value = stats.filter((x) => x.user).map((x) => x.name)
  }

  async function ensureSystemVocabulary(vocabName) {
    const count = await countStore(vocabName, false)
    if (count > 0) return count

    const res = await fetch(`/data/vocab/${vocabName}.tsv.zip`)
    if (!res.ok) return 0
    const buffer = await res.arrayBuffer()
    const tsv = decodeZipTsv(buffer)
    const rows = parseTsv(tsv, vocabName)
    await putMany(vocabName, rows, false)
    return rows.length
  }

  async function boot() {
    for (const name of systemVocabNames.value) {
      if (!included.value.includes(name)) continue
      await ensureSystemVocabulary(name)
    }

    await refreshStats()
    await reindex()
  }

  async function reindex() {
    indexing.value = true
    indexReady.value = false

    const docs = []
    for (const name of included.value) {
      const sysRows = await getAllRows(name, false)
      if (sysRows.length) {
        docs.push(...sysRows)
      } else {
        const userRows = await getAllRows(name, true)
        docs.push(...userRows)
      }
    }

    worker.postMessage({ type: 'index', payload: { docs } })
  }

  async function search(query, page = 1, pageSize = 20) {
    worker.postMessage({ type: 'search', payload: { query, page, pageSize } })
  }

  async function includeVocabulary(name) {
    if (!included.value.includes(name)) {
      included.value.push(name)
      persistIncluded()
    }
    await ensureSystemVocabulary(name)
    await refreshStats()
    await reindex()
  }

  async function clearVocabulary(name) {
    await clearStore(name, false)
    included.value = included.value.filter((x) => x !== name)
    persistIncluded()
    await refreshStats()
    await reindex()
  }

  async function removeUserVocabulary(name) {
    await clearStore(name, true)
    included.value = included.value.filter((x) => x !== name)
    persistIncluded()
    await refreshStats()
    await reindex()
  }

  async function uploadUserTsv(file) {
    const name = file.name.replace(/\.tsv$/i, '')
    if (userVocabulary.value.includes(name)) return
    const tsv = await file.text()
    const rows = parseTsv(tsv, name)
    await putMany(name, rows, true)
    included.value.push(name)
    persistIncluded()
    await refreshStats()
    await reindex()
  }

  return {
    systemVocabNames,
    included,
    indexing,
    indexReady,
    indexedCount,
    searchState,
    cacheStats,
    systemRows,
    userRows,
    boot,
    search,
    includeVocabulary,
    clearVocabulary,
    removeUserVocabulary,
    uploadUserTsv,
  }
})
