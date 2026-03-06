import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import fs from 'node:fs'
import path from 'node:path'

function listDefaultVocabs() {
  const dir = path.resolve(process.cwd(), 'public/data/vocab')
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.tsv.zip'))
    .map((f) => f.replace(/\.tsv\.zip$/i, ''))
    .sort()
}

export default defineConfig({
  plugins: [vue()],
  define: {
    __BLU_DEFAULT_VOCABS__: JSON.stringify(listDefaultVocabs()),
  },
})
