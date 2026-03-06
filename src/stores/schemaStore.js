import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useSchemaStore = defineStore('schema', () => {
  const schema = ref(null)
  const schemaFileHandle = ref(null)

  const entityTypes = computed(() => schema.value?.entity || [])
  const relationTypes = computed(() => schema.value?.relation || [])

  async function loadSchemaFromPicker() {
    const handle = await window.showOpenFilePicker({
      types: [{ description: 'Schema JSON', accept: { 'application/json': ['.json'] } }],
      multiple: false,
    }).then((x) => x[0])

    const text = await (await handle.getFile()).text()
    const parsed = JSON.parse(text)
    schema.value = parsed
    schemaFileHandle.value = handle
  }

  async function saveSchema() {
    if (!schema.value) return

    let handle = schemaFileHandle.value
    if (!handle) {
      handle = await window.showSaveFilePicker({
        suggestedName: `${schema.value.name || 'schema'}.json`,
        types: [{ description: 'Schema JSON', accept: { 'application/json': ['.json'] } }],
      })
      schemaFileHandle.value = handle
    }

    const writable = await handle.createWritable()
    await writable.write(JSON.stringify(schema.value, null, 2))
    await writable.close()
  }

  function createNewSchema() {
    schema.value = {
      name: 'New Schema',
      guideline: '',
      entity: [],
      relation: [],
    }
  }

  return {
    schema,
    schemaFileHandle,
    entityTypes,
    relationTypes,
    loadSchemaFromPicker,
    saveSchema,
    createNewSchema,
  }
})
