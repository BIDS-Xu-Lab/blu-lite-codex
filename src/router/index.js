import { createRouter, createWebHashHistory } from 'vue-router'
import LandingView from '../views/LandingView.vue'
import AnnotationView from '../views/AnnotationView.vue'
import SchemaEditorView from '../views/SchemaEditorView.vue'
import EvaluationView from '../views/EvaluationView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'landing', component: LandingView },
    { path: '/annotation', name: 'annotation', component: AnnotationView },
    { path: '/schema', name: 'schema', component: SchemaEditorView },
    { path: '/evaluation', name: 'evaluation', component: EvaluationView },
  ],
})

export default router
