import { defineConfig } from '@commitlint/config-conventional'

export default defineConfig({
  extends: ['@commitlint/config-conventional'],
  rules: {
    // type 枚举：与 Angular 提交规范一致，额外增加 wip
    'type-enum': [
      2,
      'always',
      [
        'feat',     // 新功能
        'fix',      // Bug 修复
        'docs',     // 文档变更
        'style',    // 代码格式（不影响逻辑）
        'refactor', // 重构（既不是 feat 也不是 fix）
        'perf',     // 性能优化
        'test',     // 测试相关
        'build',    // 构建系统或外部依赖变更
        'ci',       // CI 配置变更
        'chore',    // 其他杂项（不修改 src 或 test）
        'revert',   // 回滚提交
        'wip',      // 开发中（临时提交，不应出现在主分支）
      ],
    ],
    // subject 不为空
    'subject-empty': [2, 'never'],
    // type 不为空
    'type-empty': [2, 'never'],
    // subject 长度限制（最多 100 字符，考虑中文提交信息）
    'subject-max-length': [2, 'always', 100],
    // header 总长度限制
    'header-max-length': [2, 'always', 120],
    // subject 首字母不强制小写（兼容中文）
    'subject-case': [0],
  },
  prompt: {
    messages: {
      skip: '（按回车跳过）',
      max: '最多 %d 个字符',
      min: '至少 %d 个字符',
      emptyWarning: '不能为空',
      upperLimitWarning: '超出字数限制',
      lowerLimitWarning: '未达到最小字数',
    },
  },
})
