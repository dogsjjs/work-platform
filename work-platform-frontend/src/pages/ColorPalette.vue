<template>
  <div class="min-h-screen p-8" :style="{ background: 'var(--color-bg)', color: 'var(--color-text)' }">
    <div class="max-w-4xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-3xl font-semibold">配色展示</h1>
        <div class="flex items-center gap-3">
          <label class="text-sm" :style="{ color: 'var(--color-text-muted)' }">暗色模式</label>
          <button @click="toggleDark" class="px-3 py-2 rounded-md border" :style="{ borderColor: 'var(--color-border)' }">
            {{ isDark ? '关闭' : '开启' }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div v-for="token in tokens" :key="token" class="p-4 rounded-lg flex items-center gap-4" :style="cardStyle">
          <div class="w-14 h-14 rounded-md flex items-center justify-center text-sm font-medium text-white" :style="{ background: `var(--${token})` }"></div>
          <div>
            <div class="font-medium">{{ token }}</div>
            <div class="text-sm" :style="{ color: 'var(--color-text-muted)' }">{{ getValue(token) }}</div>
          </div>
        </div>
      </div>

      <div class="mt-6 text-sm" :style="{ color: 'var(--color-text-muted)' }">
        编辑 <code>src/styles/_palette.scss</code> 可实时调整配色。切换暗色模式以查看对比。
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';

const isDark = ref(document.documentElement.classList.contains('dark'));

const tokens = [
  'color-primary',
  'color-primary-600',
  'color-primary-400',
  'color-secondary',
  'color-accent',
  'color-bg',
  'color-surface',
  'color-border',
  'color-text',
  'color-text-muted',
  'color-muted',
  'color-success',
  'color-warning',
  'color-error',
  'color-info'
];

function toggleDark() {
  isDark.value = !isDark.value;
  document.documentElement.classList.toggle('dark', isDark.value);
}

function getValue(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

const cardStyle = computed(() => ({
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  boxShadow: 'var(--shadow-subtle)',
  transition: 'transform var(--transition-fast)'
}));

onMounted(() => {
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (prefersDark && !isDark.value) {
    isDark.value = true;
    document.documentElement.classList.add('dark');
  }
});
</script>

<style lang="scss">
code { background: rgba(0,0,0,0.04); padding: 2px 6px; border-radius: 6px; }

button { transition: var(--transition-fast); }
</style>
