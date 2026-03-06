<script setup>
import Button from 'primevue/button'
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <div class="min-h-screen px-8 py-12">
    <div class="max-w-6xl mx-auto">
      <div class="rounded-2xl border border-slate-200 bg-white/80 backdrop-blur p-10 shadow-lg">
        <div class="text-xs uppercase tracking-widest text-slate-500">Blu Lite</div>
        <h1 class="text-5xl mt-2 font-bold text-[#00356b]">Entity Annotation and Concept Normalization</h1>
        <p class="mt-4 text-slate-700 max-w-3xl">
          A pure frontend annotation workbench with local-first storage, schema-driven labeling, relation editing,
          and vocabulary-powered concept mapping.
        </p>

        <div class="mt-8 flex gap-3">
          <Button class="blu-btn" @click="router.push({ name: 'annotation' })">
            <font-awesome-icon :icon="['fas', 'pen-to-square']" class="mr-1" />
            Open Annotation Workspace
          </Button>
          <Button outlined @click="router.push({ name: 'schema' })">Schema Editor</Button>
        </div>

        <div class="grid md:grid-cols-3 gap-4 mt-10">
          <div class="blu-panel p-4">
            <div class="font-semibold">Entity Annotation</div>
            <div class="text-sm text-slate-600 mt-1">Overlapping spans, attributes, and review-friendly highlights.</div>
          </div>
          <div class="blu-panel p-4">
            <div class="font-semibold">Concept Mapping</div>
            <div class="text-sm text-slate-600 mt-1">MiniSearch-backed concept search over cached local vocabularies.</div>
          </div>
          <div class="blu-panel p-4">
            <div class="font-semibold">Schema and Evaluation</div>
            <div class="text-sm text-slate-600 mt-1">Design schemas and compare reviewer outputs in one SPA.</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
