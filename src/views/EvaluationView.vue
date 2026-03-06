<script setup>
import AppLayout from '../components/layout/AppLayout.vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Button from 'primevue/button'
import { ref } from 'vue'

const comparisons = ref([])

function loadPlaceholder() {
  comparisons.value = [
    { metric: 'Entity F1', reviewerA: '0.91', reviewerB: '0.88', delta: '+0.03' },
    { metric: 'Relation F1', reviewerA: '0.81', reviewerB: '0.80', delta: '+0.01' },
  ]
}
</script>

<template>
  <AppLayout>
    <template #header>
      <div class="flex items-center gap-2 w-full">
        <Button size="small" @click="loadPlaceholder">Load Reviewer Comparison</Button>
      </div>
    </template>

    <div class="blu-panel h-full p-3">
      <DataTable :value="comparisons" size="small">
        <Column field="metric" header="Metric" />
        <Column field="reviewerA" header="Reviewer A" />
        <Column field="reviewerB" header="Reviewer B" />
        <Column field="delta" header="Delta" />
      </DataTable>
    </div>

    <template #footer>
      Reviewer comparison workspace
    </template>
  </AppLayout>
</template>
