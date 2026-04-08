<script setup lang="ts">
// 根组件：带侧边导航与主内容区（基于 Vue Router）
</script>

<template>
  <div id="app" class="min-h-screen flex" :style="{ background: 'var(--color-bg)', color: 'var(--color-text)' }">
    <aside class="w-64 p-6" :style="{ background: 'var(--color-surface)', borderRight: '1px solid var(--color-border)' }">
      <h2 class="text-xl font-semibold mb-4">工作台</h2>
      <nav class="flex flex-col gap-2">
        <router-link to="/" class="px-3 py-2 rounded hover:opacity-90">首页</router-link>
        <router-link to="/colors" class="px-3 py-2 rounded hover:opacity-90">配色预览</router-link>
      </nav>
    </aside>

    <main class="flex-1 p-6">
      <router-view />
    </main>
  </div>
</template>
