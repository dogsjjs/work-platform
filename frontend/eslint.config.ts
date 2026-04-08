import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import pluginPrettier from 'eslint-plugin-prettier'
import skipFormatting from 'eslint-config-prettier/flat'

export default defineConfigWithVueTs(
  // ── 1. 作用域：只检查源码文件 ──────────────────────────────────────
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  // ── 2. 忽略目录 ────────────────────────────────────────────────────
  globalIgnores([
    '**/dist/**',
    '**/dist-ssr/**',
    '**/coverage/**',
    '**/*.d.ts',
    '**/node_modules/**',
  ]),

  // ── 3. Vue 官方规则集（推荐级别，包含 essential + strongly-recommended）──
  ...pluginVue.configs['flat/recommended'],

  // ── 4. TypeScript 严格类型检查规则 ─────────────────────────────────
  vueTsConfigs.recommended,

  // ── 5. Vitest 测试文件专属规则 ─────────────────────────────────────
  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/**/*.{ts,tsx}', 'src/**/*.{spec,test}.{ts,tsx}'],
  },

  // ── 6. Oxlint 与 ESLint 规则去重（避免重复报告）─────────────────────
  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  // ── 7. 项目自定义规则 ───────────────────────────────────────────────
  {
    name: 'app/custom-rules',
    plugins: {
      prettier: pluginPrettier,
    },
    rules: {
      // --- Prettier：将 Prettier 检查作为 ESLint 错误，IDE 中红色提示 ---
      'prettier/prettier': 'error',

      // --- Vue 规则 ---
      // 允许单词组件名（如 Index.vue），路由页面级组件常见
      'vue/multi-word-component-names': 'off',
      // <script setup> 内 defineProps 不强制 default（TS 类型已足够）
      'vue/require-default-prop': 'off',
      // 强制 SFC 块顺序：<script> → <template> → <style>
      'vue/block-order': ['error', { order: ['script', 'template', 'style'] }],
      // 强制使用 <script setup> 组合式 API
      'vue/component-api-style': ['error', ['script-setup']],
      // defineXxx 宏的书写顺序
      'vue/define-macros-order': [
        'error',
        { order: ['defineOptions', 'defineProps', 'defineEmits', 'defineSlots'] },
      ],
      // 组件名使用 PascalCase
      'vue/component-name-in-template-casing': ['error', 'PascalCase'],
      // 禁止在模板中使用 v-html（XSS 风险），需要时逐行禁用并注明原因
      'vue/no-v-html': 'error',

      // --- TypeScript 规则 ---
      // 禁止隐式 any，显式 any 给 warn（逐步收紧）
      '@typescript-eslint/no-explicit-any': 'warn',
      // 未使用变量报错，_前缀的允许（用于占位参数）
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // 强制使用 import type 导入纯类型（有助于 tree-shaking）
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', disallowTypeAnnotations: false },
      ],
      // 禁止使用 ! 非空断言（应使用可选链或明确的类型守卫）
      '@typescript-eslint/no-non-null-assertion': 'warn',
      // 禁止空函数（测试 mock 除外）
      '@typescript-eslint/no-empty-function': ['error', { allow: ['arrowFunctions'] }],

      // --- 通用代码质量规则 ---
      // 生产代码禁止 console.log，允许 warn/error
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // 禁止 debugger 语句
      'no-debugger': 'error',
      // 禁止重复导入
      'no-duplicate-imports': 'error',
    },
  },

  // ── 8. 关闭与 Prettier 冲突的 ESLint 格式化规则（必须放最后）────────
  skipFormatting,
)
