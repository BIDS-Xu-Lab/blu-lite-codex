<script setup>
import { computed } from 'vue'
import Drawer from 'primevue/drawer'
import Tabs from 'primevue/tabs'
import TabList from 'primevue/tablist'
import Tab from 'primevue/tab'
import TabPanels from 'primevue/tabpanels'
import TabPanel from 'primevue/tabpanel'
import ToggleSwitch from 'primevue/toggleswitch'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Button from 'primevue/button'
import FileUpload from 'primevue/fileupload'
import { useAppStore } from '../../stores/appStore'
import { useVocabStore } from '../../stores/vocabStore'

const appStore = useAppStore()
const vocabStore = useVocabStore()

const totalRecords = computed(() => vocabStore.cacheStats.reduce((sum, item) => sum + item.count, 0))

function includeVocab(name) {
  vocabStore.includeVocabulary(name)
}

function clearVocab(name) {
  vocabStore.clearVocabulary(name)
}

function removeUser(name) {
  vocabStore.removeUserVocabulary(name)
}

function onUserUpload(event) {
  const file = event.files?.[0]
  if (!file) return
  vocabStore.uploadUserTsv(file)
}
</script>

<template>
  <Drawer v-model:visible="appStore.settingsOpen" position="left" class="!w-[300px]">
    <template #header>
      <div class="font-semibold">Settings</div>
    </template>

    <Tabs value="general" class="h-full">
      <TabList>
        <Tab value="general">General</Tab>
        <Tab value="agent">Agent</Tab>
        <Tab value="vocabulary">Vocabulary</Tab>
      </TabList>
      <TabPanels class="text-sm">
        <TabPanel value="general">
          <div class="flex items-center justify-between">
            <span>Annotation Auto-save</span>
            <ToggleSwitch v-model="appStore.autoSave" />
          </div>
        </TabPanel>
        <TabPanel value="agent">
          <div class="space-y-3">
            <Select v-model="appStore.agent.type" :options="['OpenAI.com', 'Azure']" />
            <InputText v-model="appStore.agent.baseUrl" placeholder="OpenAI base_url" fluid />
            <InputText v-model="appStore.agent.apiKey" type="password" placeholder="OpenAI api_key" fluid />
            <InputText v-model="appStore.agent.model" placeholder="Model" fluid />
          </div>
        </TabPanel>
        <TabPanel value="vocabulary">
          <div class="space-y-3 text-xs">
            <div class="blu-panel p-2">
              <div>Collections: {{ vocabStore.cacheStats.length }}</div>
              <div>Total Records: {{ totalRecords }}</div>
            </div>

            <div>
              <div class="font-medium mb-1">System Vocabularies</div>
              <div class="space-y-1">
                <div v-for="row in vocabStore.systemRows" :key="row.name" class="blu-panel p-2 flex items-center justify-between gap-2">
                  <div>
                    <div>{{ row.name }}</div>
                    <div class="text-slate-500">{{ row.count }} records</div>
                  </div>
                  <div class="flex items-center gap-1">
                    <span class="text-[11px]">{{ row.included ? 'Included' : 'Not Included' }}</span>
                    <Button size="small" text @click="row.included ? clearVocab(row.name) : includeVocab(row.name)">
                      {{ row.included ? 'Clear Cache' : 'Include' }}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div class="font-medium mb-1">User Cached Vocabularies</div>
              <FileUpload
                mode="basic"
                accept=".tsv"
                :max-file-size="200000000"
                choose-label="Upload TSV"
                auto
                custom-upload
                @uploader="onUserUpload"
                class="mb-2"
              />
              <div class="space-y-1">
                <div v-for="row in vocabStore.userRows" :key="row.name" class="blu-panel p-2 flex items-center justify-between gap-2">
                  <div>
                    <div>{{ row.name }}</div>
                    <div class="text-slate-500">{{ row.count }} records</div>
                  </div>
                  <Button size="small" text severity="danger" @click="removeUser(row.name)">Remove</Button>
                </div>
              </div>
            </div>
          </div>
        </TabPanel>
      </TabPanels>
    </Tabs>
  </Drawer>
</template>
