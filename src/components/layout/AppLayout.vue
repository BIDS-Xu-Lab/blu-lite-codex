<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Button from 'primevue/button'
import SettingsDrawer from '../settings/SettingsDrawer.vue'
import { useAppStore } from '../../stores/appStore'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const navItems = computed(() => [
  { label: 'Annotation', icon: 'pen-to-square', name: 'annotation' },
  { label: 'Schema', icon: 'sitemap', name: 'schema' },
  { label: 'Evaluation', icon: 'scale-balanced', name: 'evaluation' },
])

function goto(name) {
  router.push({ name })
}
</script>

<template>
  <div class="h-screen flex overflow-hidden">
    <aside class="w-16 bg-[#00264f] text-white flex flex-col justify-between py-3">
      <div class="space-y-2 px-2">
        <Button
          v-for="item in navItems"
          :key="item.name"
          text
          rounded
          class="w-12 h-12 !text-white"
          :class="route.name === item.name ? '!bg-white/20' : ''"
          @click="goto(item.name)"
          v-tooltip.bottom="item.label"
        >
          <template #icon>
            <font-awesome-icon :icon="['fas', item.icon]" />
          </template>
        </Button>
      </div>

      <div class="space-y-2 px-2">
        <Button text rounded class="w-12 h-12 !text-white" @click="appStore.settingsOpen = true" v-tooltip.bottom="'Settings'">
          <template #icon><font-awesome-icon :icon="['fas', 'gear']" /></template>
        </Button>
        <Button text rounded class="w-12 h-12 !text-white" v-tooltip.bottom="'User Profile'">
          <template #icon><font-awesome-icon :icon="['fas', 'user']" /></template>
        </Button>
      </div>
    </aside>

    <section class="flex-1 flex flex-col min-w-0">
      <header class="h-12 border-b border-slate-200 bg-white px-3 flex items-center">
        <slot name="header" />
      </header>
      <main class="flex-1 overflow-hidden p-3">
        <slot />
      </main>
      <footer class="h-4 bg-white border-t border-slate-200 px-3 text-[11px] flex items-center">
        <slot name="footer" />
      </footer>
    </section>

    <SettingsDrawer />
  </div>
</template>
