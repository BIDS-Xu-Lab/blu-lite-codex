<script setup>
import { computed, ref } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Textarea from 'primevue/textarea'
import { useSchemaStore } from '../stores/schemaStore'

const schemaStore = useSchemaStore()
const selectedType = ref(null)
const selectedKind = ref('entity')

const types = computed(() => {
  const entity = (schemaStore.schema?.entity || []).map((item) => ({ ...item, kind: 'entity' }))
  const relation = (schemaStore.schema?.relation || []).map((item) => ({ ...item, kind: 'relation' }))
  return [...entity, ...relation]
})

function onNew() {
  if (schemaStore.schema && !confirm('This will overwrite the current schema in use. Continue?')) return
  schemaStore.createNewSchema()
  selectedType.value = null
}

function addEntity() {
  if (!schemaStore.schema) schemaStore.createNewSchema()
  const obj = { name: `entity_${(schemaStore.schema.entity || []).length + 1}`, attrs: [] }
  schemaStore.schema.entity.push(obj)
  selectedType.value = obj
  selectedKind.value = 'entity'
}

function addRelation() {
  if (!schemaStore.schema) schemaStore.createNewSchema()
  const obj = { name: `relation_${(schemaStore.schema.relation || []).length + 1}`, from_entity: '', to_entity: '', attrs: [] }
  schemaStore.schema.relation.push(obj)
  selectedType.value = obj
  selectedKind.value = 'relation'
}

function removeType(item) {
  if (!schemaStore.schema) return
  if (item.kind === 'entity') {
    schemaStore.schema.entity = schemaStore.schema.entity.filter((x) => x !== item)
  } else {
    schemaStore.schema.relation = schemaStore.schema.relation.filter((x) => x !== item)
  }
  if (selectedType.value === item) selectedType.value = null
}
</script>

<template>
  <AppLayout>
    <template #header>
      <div class="flex items-center gap-2 w-full">
        <Button size="small" @click="onNew">New</Button>
        <Button size="small" @click="schemaStore.saveSchema">Save</Button>
        <Button size="small" outlined @click="schemaStore.loadSchemaFromPicker">Load</Button>
        <div class="text-xs text-slate-500 ml-auto">{{ schemaStore.schema?.name || 'No schema loaded' }}</div>
      </div>
    </template>

    <div class="h-full grid grid-cols-[320px_1fr] gap-3">
      <section class="blu-panel p-3 overflow-auto">
        <div class="flex items-center justify-between mb-2">
          <div class="font-medium">Types</div>
          <div class="flex gap-1">
            <Button size="small" text @click="addEntity">+ Entity</Button>
            <Button size="small" text @click="addRelation">+ Relation</Button>
          </div>
        </div>

        <div class="space-y-1">
          <div v-for="item in types" :key="`${item.kind}-${item.name}`" class="flex items-center justify-between p-2 rounded border border-slate-200">
            <button class="text-left flex-1" @click="selectedType = item; selectedKind = item.kind">{{ item.name }}</button>
            <div class="flex gap-1">
              <Button text size="small" @click="selectedType = item; selectedKind = item.kind">
                <font-awesome-icon :icon="['fas', 'pen']" />
              </Button>
              <Button text size="small" severity="danger" @click="removeType(item)">
                <font-awesome-icon :icon="['fas', 'trash']" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section class="blu-panel p-3 overflow-auto">
        <template v-if="selectedType">
          <div class="text-sm font-medium mb-2">{{ selectedKind === 'entity' ? 'Entity' : 'Relation' }} Editor</div>
          <div class="space-y-3 max-w-2xl">
            <InputText v-model="selectedType.name" placeholder="Name" fluid />
            <template v-if="selectedKind === 'relation'">
              <InputText v-model="selectedType.from_entity" placeholder="From entity" fluid />
              <InputText v-model="selectedType.to_entity" placeholder="To entity" fluid />
            </template>
            <Textarea v-if="schemaStore.schema" v-model="schemaStore.schema.guideline" placeholder="Guideline HTML" rows="8" fluid />
          </div>
        </template>
        <div v-else class="text-slate-500 text-sm">Select an entity/relation to edit.</div>
      </section>
    </div>

    <template #footer>
      Entities: {{ schemaStore.entityTypes.length }} | Relations: {{ schemaStore.relationTypes.length }}
    </template>
  </AppLayout>
</template>
