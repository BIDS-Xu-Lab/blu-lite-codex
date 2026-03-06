import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { addEntityToIndexes, createEntity, getAllEntities, isValidAnnotationJson, removeEntity, toAnnotationJson, mergeAttrsWithSchema, countRelations } from '../utils/annotation'

export const useAnnotationStore = defineStore('annotation', () => {
  const files = ref([])
  const currentFileId = ref(null)
  const keyword = ref('')
  const showAttrs = ref(true)
  const showIds = ref(false)
  const guidelineOpen = ref(false)
  const activeEntityId = ref(null)

  const currentFile = computed(() => files.value.find((f) => f.id === currentFileId.value) || null)
  const totalEntities = computed(() => files.value.reduce((sum, f) => sum + getAllEntities(f.data.indexes).length, 0))
  const totalRelations = computed(() => files.value.reduce((sum, f) => sum + countRelations(f.data.indexes), 0))

  async function loadFolder() {
    const dirHandle = await window.showDirectoryPicker()
    const loaded = []

    for await (const [name, handle] of dirHandle.entries()) {
      if (handle.kind !== 'file') continue
      if (!(name.endsWith('.txt') || name.endsWith('.json'))) continue

      const file = await handle.getFile()

      if (name.endsWith('.txt')) {
        const content = await file.text()
        const jsonName = name.replace(/\.txt$/i, '.json')
        const data = toAnnotationJson(jsonName, content)
        const jsonHandle = await dirHandle.getFileHandle(jsonName, { create: true })
        const writable = await jsonHandle.createWritable()
        await writable.write(JSON.stringify(data, null, 2))
        await writable.close()
        await dirHandle.removeEntry(name)

        loaded.push({
          id: crypto.randomUUID(),
          name: jsonName,
          handle: jsonHandle,
          dirHandle,
          data,
          dirty: false,
          candidates: [],
        })
      } else {
        const raw = await file.text()
        try {
          const parsed = JSON.parse(raw)
          if (!isValidAnnotationJson(parsed)) continue
          loaded.push({
            id: crypto.randomUUID(),
            name,
            handle,
            dirHandle,
            data: parsed,
            dirty: false,
            candidates: [],
          })
        } catch {
          // skip invalid json
        }
      }
    }

    files.value = loaded.sort((a, b) => a.name.localeCompare(b.name))
    currentFileId.value = files.value[0]?.id || null
    refreshCandidatesForCurrent()
  }

  async function saveFile(fileId) {
    const file = files.value.find((f) => f.id === fileId)
    if (!file) return
    const writable = await file.handle.createWritable()
    await writable.write(JSON.stringify(file.data, null, 2))
    await writable.close()
    file.dirty = false
  }

  async function saveAll() {
    for (const file of files.value) {
      await saveFile(file.id)
    }
  }

  function removeFile(fileId) {
    files.value = files.value.filter((f) => f.id !== fileId)
    if (currentFileId.value === fileId) {
      currentFileId.value = files.value[0]?.id || null
    }
  }

  function selectFile(fileId) {
    currentFileId.value = fileId
    refreshCandidatesForCurrent()
  }

  function addEntityFromSelection({ begin, end, semantic, schemaEntity }) {
    if (!currentFile.value || begin >= end) return
    const attrs = mergeAttrsWithSchema(schemaEntity?.attrs || [], {})
    const entity = createEntity({ begin, end, semantic, attrs })
    addEntityToIndexes(currentFile.value.data.indexes, entity)
    currentFile.value.dirty = true
    refreshCandidatesForCurrent()
  }

  function deleteEntity(entityId) {
    if (!currentFile.value) return
    removeEntity(currentFile.value.data.indexes, entityId)
    currentFile.value.dirty = true
    refreshCandidatesForCurrent()
  }

  function updateEntityAttrs(entityId, attrs) {
    if (!currentFile.value) return
    const entities = getAllEntities(currentFile.value.data.indexes)
    const target = entities.find((e) => e.id === entityId)
    if (!target) return
    target.attrs = attrs
    currentFile.value.dirty = true
  }

  function getGlobalEntityDictionary() {
    const map = new Map()
    files.value.forEach((f) => {
      getAllEntities(f.data.indexes).forEach((e) => {
        const text = f.data.content.slice(e.begin, e.end)
        if (text.trim()) map.set(`${e.semantic}::${text}`, { semantic: e.semantic, text })
      })
    })
    return [...map.values()]
  }

  function isSpanAnnotated(begin, end) {
    if (!currentFile.value) return false
    return getAllEntities(currentFile.value.data.indexes).some((e) => !(end <= e.begin || begin >= e.end))
  }

  function refreshCandidatesForCurrent() {
    const file = currentFile.value
    if (!file) return

    const candidates = []
    const dict = getGlobalEntityDictionary()

    dict.forEach(({ semantic, text }) => {
      let idx = 0
      while (idx < file.data.content.length) {
        const found = file.data.content.indexOf(text, idx)
        if (found === -1) break
        const begin = found
        const end = found + text.length
        if (!isSpanAnnotated(begin, end)) {
          candidates.push({ id: `${semantic}-${begin}-${end}`, semantic, begin, end, text })
        }
        idx = found + text.length
      }
    })

    file.candidates = candidates
  }

  function acceptCandidate(candidate) {
    addEntityFromSelection({ begin: candidate.begin, end: candidate.end, semantic: candidate.semantic, schemaEntity: null })
    currentFile.value.candidates = currentFile.value.candidates.filter((c) => c.id !== candidate.id)
  }

  function acceptAllCandidates() {
    const all = [...(currentFile.value?.candidates || [])]
    all.forEach((c) => addEntityFromSelection({ begin: c.begin, end: c.end, semantic: c.semantic, schemaEntity: null }))
    if (currentFile.value) currentFile.value.candidates = []
  }

  return {
    files,
    currentFile,
    keyword,
    showAttrs,
    showIds,
    guidelineOpen,
    activeEntityId,
    totalEntities,
    totalRelations,
    loadFolder,
    saveFile,
    saveAll,
    removeFile,
    selectFile,
    addEntityFromSelection,
    deleteEntity,
    updateEntityAttrs,
    refreshCandidatesForCurrent,
    acceptCandidate,
    acceptAllCandidates,
  }
})
