import js from '@eslint/js'
import globals from 'globals'
import prettier from 'eslint-config-prettier/flat'

const rules = {
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
}

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'media/**', 'public/fonts/**'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: { ...rules, 'no-console': ['warn', { allow: ['warn', 'error'] }] },
  },
  {
    files: ['public/admin/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: { ...rules, 'no-console': ['warn', { allow: ['warn', 'error'] }] },
  },
  {
    files: ['public/boot.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: { ...globals.browser },
    },
    rules,
  },
  {
    files: [
      'scripts/**/*.{js,mjs}',
      'server/**/*.js',
      'api/**/*.js',
      'tests/**/*.{js,mjs}',
      'middleware.js',
      '*.config.{js,mjs}',
      'eslint.config.mjs',
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules,
  },
  prettier,
]
