<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import { useAnnotationStore } from '../stores/annotationStore'
import { useSchemaStore } from '../stores/schemaStore'
import { useVocabStore } from '../stores/vocabStore'
import Button from 'primevue/button'
import TieredMenu from 'primevue/tieredmenu'
import ToggleSwitch from 'primevue/toggleswitch'
import InputText from 'primevue/inputtext'
import Popover from 'primevue/popover'
import Panel from 'primevue/panel'
import Menu from 'primevue/menu'
import Dialog from 'primevue/dialog'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'

import { getAllEntities } from '../utils/annotation'

const annotationStore = useAnnotationStore()
const schemaStore = useSchemaStore()
const vocabStore = useVocabStore()

const fileMenu = ref()
const samplesMenu = ref()
const helpMenu = ref()
const autoPopover = ref()

const searchTimer = ref(null)
const searchText = ref('')
const highlightQuery = ref('')

const selectedRange = ref({ begin: 0, end: 0, text: '' })
const selectedSemantic = ref('')
const showAttrDialog = ref(false)
const editingEntity = ref(null)
const showConceptPanel = ref(false)
const mappingTarget = ref(null)
const conceptQuery = ref('')
const conceptPage = ref(1)

const sort = ref('name')
const filePage = ref(1)
const pageSize = 20

const fileRows = computed(() => {
  const rows = [...annotationStore.files]
  if (sort.value === 'name') rows.sort((a, b) => a.name.localeCompare(b.name))
  const start = (filePage.value - 1) * pageSize
  return rows.slice(start, start + pageSize)
})

const entities = computed(() => getAllEntities(annotationStore.currentFile?.data?.indexes || {}))
const renderedHtml = computed(() => {
  const file = annotationStore.currentFile
  if (!file) return ''
  const chars = [...file.data.content]
  const marks = Array(chars.length).fill(0)

  entities.value.forEach((e) => {
    for (let i = e.begin; i < e.end; i += 1) {
      if (i >= 0 && i < marks.length) marks[i] += 1
    }
  })

  const candidates = file.candidates || []
  const candidateAt = new Map()
  candidates.forEach((c) => {
    for (let i = c.begin; i < c.end; i += 1) {
      candidateAt.set(i, c.id)
    }
  })

  const q = highlightQuery.value.trim().toLowerCase()
  const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

  return chars.map((ch, idx) => {
    const highlighted = q && file.data.content.slice(idx, idx + q.length).toLowerCase() === q
    if (marks[idx] > 0) {
      return `<span class="annotation-mark">${escape(ch)}</span>`
    }
    if (candidateAt.has(idx)) {
      const id = candidateAt.get(idx)
      return `<span class="candidate-mark" data-candidate-id="${id}">${escape(ch)}</span>`
    }
    if (highlighted) {
      return `<span style="background:#fef08a">${escape(ch)}</span>`
    }
    return escape(ch)
  }).join('')
})

const fileMenuItems = computed(() => [
  { label: 'Load File(s)', icon: 'pi pi-folder-open', command: () => annotationStore.loadFolder() },
  { label: 'Dump Files', icon: 'pi pi-download', command: () => annotationStore.saveAll() },
  { label: 'Export', icon: 'pi pi-file-export', command: () => annotationStore.saveAll() },
])

const samplesItems = [{ label: 'Load sample set', icon: 'pi pi-database' }]
const helpItems = [{ label: 'Quick Tour' }, { label: 'Tutorial' }, { label: 'Wiki' }]

const semanticOptions = computed(() => (schemaStore.schema?.entity || []).map((e) => e.name))

const footerStats = computed(() => ({
  files: annotationStore.files.length,
  chars: annotationStore.currentFile?.data?.content?.length || 0,
  tokens: (annotationStore.currentFile?.data?.content || '').split(/\s+/).filter(Boolean).length,
  entities: entities.value.length,
  relations: annotationStore.totalRelations,
}))

function toggleMenu(menuRef, event) {
  menuRef?.toggle(event)
}

function onSelectInTextarea(event) {
  const el = event.target
  const begin = el.selectionStart
  const end = el.selectionEnd
  selectedRange.value = { begin, end, text: el.value.slice(begin, end) }
}

function addSelectionAnnotation() {
  if (!selectedSemantic.value || selectedRange.value.begin === selectedRange.value.end) return
  const schemaEntity = (schemaStore.schema?.entity || []).find((e) => e.name === selectedSemantic.value)
  annotationStore.addEntityFromSelection({
    begin: selectedRange.value.begin,
    end: selectedRange.value.end,
    semantic: selectedSemantic.value,
    schemaEntity,
  })
}

function runMagicWand() {
  annotationStore.refreshCandidatesForCurrent()
}

function openAttrDialog(entity) {
  editingEntity.value = JSON.parse(JSON.stringify(entity))
  showAttrDialog.value = true
}

function saveAttrs() {
  annotationStore.updateEntityAttrs(editingEntity.value.id, editingEntity.value.attrs)
  showAttrDialog.value = false
}

function openConceptPanel(entity) {
  mappingTarget.value = entity
  showConceptPanel.value = true
  conceptQuery.value = ''
  conceptPage.value = 1
  vocabStore.search('', 1, 20)
}

function mapConcept(row) {
  const attrs = mappingTarget.value.attrs || {}
  if (attrs.concept?.annotationValue === row.concept_id && attrs.vocabulary?.annotationValue === row.vocabulary) {
    delete attrs.concept
    delete attrs.vocabulary
  } else {
    attrs.concept = {
      id: `${Date.now()}-concept`,
      attrKey: 'concept',
      attrType: 'text',
      annotationValue: row.concept_id,
      attrValue: '',
      attrIcon: '',
    }
    attrs.vocabulary = {
      id: `${Date.now()}-vocab`,
      attrKey: 'vocabulary',
      attrType: 'text',
      annotationValue: row.vocabulary,
      attrValue: '',
      attrIcon: '',
    }
  }
  annotationStore.updateEntityAttrs(mappingTarget.value.id, attrs)
}

function searchConcept() {
  vocabStore.search(conceptQuery.value, conceptPage.value, 20)
}

watch(searchText, (v) => {
  if (searchTimer.value) clearTimeout(searchTimer.value)
  searchTimer.value = setTimeout(() => {
    highlightQuery.value = v
  }, 1000)
})

onMounted(async () => {
  await vocabStore.boot()
})

function onRenderedClick(event) {
  const target = event.target
  const id = target?.dataset?.candidateId
  if (!id || !annotationStore.currentFile) return
  const candidate = annotationStore.currentFile.candidates.find((c) => c.id === id)
  if (candidate) annotationStore.acceptCandidate(candidate)
}

const entityMenu = ref()
const menuEntity = ref(null)
const entityMenuItems = computed(() => {
  if (!menuEntity.value) return []
  const mappedConcept = menuEntity.value.attrs?.concept?.annotationValue
  const mappedVocab = menuEntity.value.attrs?.vocabulary?.annotationValue
  const label = mappedConcept && mappedVocab
    ? `Edit ${mappedConcept}(${mappedVocab})`
    : 'Concept Mapping'
  return [
    { label: 'Edit Attribute', command: () => openAttrDialog(menuEntity.value) },
    { label, command: () => openConceptPanel(menuEntity.value) },
    { label: 'Delete', command: () => annotationStore.deleteEntity(menuEntity.value.id) },
  ]
})

function showEntityMenu(event, entity) {
  menuEntity.value = entity
  entityMenu.value.toggle(event)
}
</script>

<template>
  <AppLayout>
    <template #header>
      <div class="flex flex-nowrap items-center gap-2 w-full overflow-x-auto whitespace-nowrap">
        <div class="flex items-center gap-1 border rounded px-2 py-1">
          <Button size="small" @click="schemaStore.loadSchemaFromPicker" v-tooltip.bottom="'Load annotation schema'">Schema</Button>
          <span class="text-xs">{{ schemaStore.schema?.name || 'None' }}</span>
          <ToggleSwitch v-if="schemaStore.schema?.guideline" v-model="annotationStore.guidelineOpen" />
          <span v-if="schemaStore.schema?.guideline" class="text-xs">Guideline</span>
        </div>

        <Button size="small" outlined @click="toggleMenu(fileMenu, $event)" v-tooltip.bottom="'File operations'">File</Button>
        <TieredMenu ref="fileMenu" :model="fileMenuItems" popup />

        <Button size="small" :disabled="!annotationStore.files.length" @click="annotationStore.saveAll" v-tooltip.bottom="'Save all files'">Save all</Button>

        <IconField>
          <InputText v-model="searchText" placeholder="Search and highlight" class="w-56" />
          <InputIcon class="pi pi-clock" @click="searchText=''; highlightQuery=''"></InputIcon>
        </IconField>

        <Button size="small" outlined @click="toggleMenu(autoPopover, $event)" v-tooltip.bottom="'Automate candidates'">
          <font-awesome-icon :icon="['fas', 'wand-magic-sparkles']" class="mr-1" />
          Automate
        </Button>
        <Button size="small" outlined @click="runMagicWand" v-tooltip.bottom="'Automatic annotate same words for current document'">
          Magic Wand
        </Button>
        <Popover ref="autoPopover">
          <div class="text-sm space-y-2">
            <div>Found {{ annotationStore.currentFile?.candidates?.length || 0 }} candidates</div>
            <Button size="small" @click="annotationStore.acceptAllCandidates">Accept All</Button>
          </div>
        </Popover>

        <div class="flex items-center gap-1">
          <Button
            size="small"
            :outlined="!annotationStore.showAttrs"
            @click="annotationStore.showAttrs = true"
          >
            Show Attrs
          </Button>
          <Button
            size="small"
            :outlined="annotationStore.showAttrs"
            @click="annotationStore.showAttrs = false"
          >
            Hide Attrs
          </Button>
        </div>

        <Button size="small" outlined @click="toggleMenu(samplesMenu, $event)">Samples</Button>
        <TieredMenu ref="samplesMenu" :model="samplesItems" popup />

        <Button size="small" outlined @click="toggleMenu(helpMenu, $event)">Help</Button>
        <TieredMenu ref="helpMenu" :model="helpItems" popup />
      </div>
    </template>

    <div class="h-full grid" :class="annotationStore.guidelineOpen ? 'grid-cols-[260px_1fr_400px]' : 'grid-cols-[260px_1fr]'">
      <section class="blu-panel p-2 mr-3 overflow-auto">
        <div class="flex items-center justify-between mb-2 text-xs">
          <span>Total: {{ annotationStore.files.length }}</span>
          <select v-model="sort" class="border rounded text-xs">
            <option value="name">Sort by name</option>
          </select>
        </div>

        <div class="space-y-1">
          <div v-for="row in fileRows" :key="row.id" class="p-2 border rounded text-xs" :class="annotationStore.currentFile?.id===row.id?'bg-blue-50 border-blue-300':''">
            <div class="flex items-center justify-between gap-1">
              <button class="truncate text-left" @click="annotationStore.selectFile(row.id)">{{ row.name }}</button>
              <div class="flex gap-1">
                <Button text size="small" @click="annotationStore.saveFile(row.id)"><font-awesome-icon :icon="['fas', 'floppy-disk']" /></Button>
                <Button text size="small" severity="danger" @click="annotationStore.removeFile(row.id)"><font-awesome-icon :icon="['fas', 'trash']" /></Button>
              </div>
            </div>
          </div>
        </div>

        <div class="mt-2 text-xs flex items-center justify-between">
          <Button text size="small" :disabled="filePage===1" @click="filePage-=1">Prev</Button>
          <span>Page {{ filePage }}</span>
          <Button text size="small" :disabled="filePage*20>=annotationStore.files.length" @click="filePage+=1">Next</Button>
        </div>
      </section>

      <section class="blu-panel p-3 overflow-auto">
        <div class="flex items-center gap-2 mb-2">
          <Button size="small" @click="annotationStore.loadFolder" v-tooltip.bottom="'Load annotation folder'">Load Folder</Button>
          <select v-model="selectedSemantic" class="border rounded px-2 py-1 text-sm">
            <option value="">Select entity type</option>
            <option v-for="s in semanticOptions" :key="s" :value="s">{{ s }}</option>
          </select>
          <Button size="small" :disabled="!selectedSemantic" @click="addSelectionAnnotation">Annotate Selection</Button>
          <span class="text-xs text-slate-500 ml-auto">Selection: {{ selectedRange.begin }}-{{ selectedRange.end }}</span>
        </div>

        <textarea
          v-if="annotationStore.currentFile"
          class="w-full h-36 border rounded p-2 text-sm font-mono"
          :value="annotationStore.currentFile.data.content"
          @select="onSelectInTextarea"
          readonly
        />

        <div class="mt-3 border rounded p-2 min-h-44 text-sm whitespace-pre-wrap font-mono" v-html="renderedHtml" @click="onRenderedClick"></div>

        <div class="mt-3 space-y-2">
          <div v-for="entity in entities" :key="entity.id" class="border rounded p-2 text-xs">
            <div class="flex items-start justify-between gap-2">
              <div>
                <span class="px-2 py-0.5 rounded bg-blue-100 mr-2">{{ entity.semantic }}</span>
                <span class="text-slate-600">[{{ entity.begin }}, {{ entity.end }}]</span>
                <span v-if="annotationStore.showIds" class="ml-2 text-slate-400">{{ entity.id }}</span>
              </div>
              <Button size="small" text @click="showEntityMenu($event, entity)">
                <font-awesome-icon :icon="['fas', 'ellipsis']" />
              </Button>
            </div>

            <div class="mt-1 text-slate-700">{{ annotationStore.currentFile?.data.content.slice(entity.begin, entity.end) }}</div>

            <div v-if="annotationStore.showAttrs" class="mt-1 flex flex-wrap gap-1">
              <span v-for="(v, k) in entity.attrs" :key="k" class="text-[11px] px-1.5 py-0.5 rounded bg-slate-100">
                {{ k }}: {{ v.annotationValue }}
              </span>
            </div>
          </div>
        </div>

        <Menu ref="entityMenu" popup :model="entityMenuItems" />
      </section>

      <aside v-if="annotationStore.guidelineOpen" class="blu-panel ml-3 p-3 overflow-auto">
        <div class="font-medium mb-2">Guideline</div>
        <div class="prose prose-sm max-w-none" v-html="schemaStore.schema?.guideline"></div>
      </aside>
    </div>

    <Panel v-if="showConceptPanel" toggleable class="!fixed !right-4 !top-20 !w-[300px] z-20">
      <template #header>
        <div class="text-sm">
          <div>{{ mappingTarget?.semantic }}</div>
          <div class="text-xs text-slate-500">
            {{ mappingTarget?.attrs?.concept?.annotationValue || 'No concept mapped' }}
          </div>
        </div>
      </template>
      <div class="space-y-2 text-xs">
        <div class="flex gap-1">
          <InputText v-model="conceptQuery" placeholder="Search concept" class="flex-1" @keyup.enter="searchConcept" />
          <Button size="small" @click="searchConcept">Search</Button>
        </div>

        <div class="max-h-[320px] overflow-auto border rounded">
          <div v-for="row in vocabStore.searchState.results" :key="row.id || row.uid" class="p-2 border-b flex items-start justify-between gap-2">
            <div>
              <div class="font-medium">{{ row.concept_id }}</div>
              <div>{{ row.terms?.split('|')[0] }}</div>
              <div class="text-slate-500">{{ row.description }}</div>
            </div>
            <Button size="small" text @click="mapConcept(row)">
              {{ mappingTarget?.attrs?.concept?.annotationValue === row.concept_id ? 'De-select' : 'Select' }}
            </Button>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <Button size="small" text :disabled="conceptPage===1" @click="conceptPage-=1; searchConcept()">Prev</Button>
          <span>{{ vocabStore.searchState.total }} matches</span>
          <Button size="small" text :disabled="conceptPage*20>=vocabStore.searchState.total" @click="conceptPage+=1; searchConcept()">Next</Button>
        </div>
      </div>
    </Panel>

    <Dialog v-model:visible="showAttrDialog" header="Edit Attributes" modal>
      <div class="space-y-2 min-w-[480px]">
        <div v-for="(value, key) in editingEntity?.attrs" :key="key" class="grid grid-cols-[130px_1fr] gap-2 items-center">
          <InputText :model-value="key" readonly />
          <InputText v-model="value.annotationValue" />
        </div>
        <Button size="small" text @click="editingEntity.attrs[`custom_${Date.now()}`]={ id: `${Date.now()}`, attrKey:'custom', annotationValue:'', attrType:'text', attrIcon:'', attrValue:'' }">
          + Add Custom Attribute
        </Button>
      </div>
      <template #footer>
        <Button text @click="showAttrDialog=false">Cancel</Button>
        <Button @click="saveAttrs">Save</Button>
      </template>
    </Dialog>

    <template #footer>
      <div class="w-full flex items-center justify-between text-[11px]">
        <div>
          Files: {{ footerStats.files }} | Chars: {{ footerStats.chars.toLocaleString() }} | Tokens: {{ footerStats.tokens.toLocaleString() }} |
          Annotated Entities: {{ footerStats.entities }} | Annotated Relations: {{ footerStats.relations }}
        </div>
        <div>
          <font-awesome-icon :icon="['fas', vocabStore.indexReady ? 'circle-check' : 'spinner']" class="mr-1" />
          {{ vocabStore.indexReady ? 'Vocabulary Index Ready' : 'Indexing Vocabulary' }}
          ({{ vocabStore.indexedCount.toLocaleString() }})
        </div>
      </div>
    </template>
  </AppLayout>
</template>
