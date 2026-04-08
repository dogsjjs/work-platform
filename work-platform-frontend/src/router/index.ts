import { createRouter, createWebHistory } from 'vue-router'
import Home from '../pages/Home.vue'
import ColorPalette from '../pages/ColorPalette.vue'

const routes = [
  { path: '/', name: 'Home', component: Home },
  { path: '/colors', name: 'ColorPalette', component: ColorPalette }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

export default router
