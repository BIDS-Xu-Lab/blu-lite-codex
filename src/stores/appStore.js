import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const KEY = 'blu-lite-settings'

export const useAppStore = defineStore('app', () => {
  const settingsOpen = ref(false)
  const autoSave = ref(false)
  const agent = ref({
    type: 'OpenAI.com',
    baseUrl: '',
    apiKey: '',
    model: 'gpt-5.1-codex-mini',
  })

  const raw = localStorage.getItem(KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      autoSave.value = Boolean(parsed.autoSave)
      agent.value = { ...agent.value, ...(parsed.agent || {}) }
    } catch {
      // ignore bad persisted settings
    }
  }

  watch([autoSave, agent], () => {
    localStorage.setItem(KEY, JSON.stringify({ autoSave: autoSave.value, agent: agent.value }))
  }, { deep: true })

  return { settingsOpen, autoSave, agent }
})
