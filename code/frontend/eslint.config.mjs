import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import unicorn from 'eslint-plugin-unicorn';
import unusedImports from 'eslint-plugin-unused-imports';
import boundaries from 'eslint-plugin-boundaries';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      unicorn,
      'unused-imports': unusedImports,
      boundaries,
    },
    settings: {
      'boundaries/elements': [
        { type: 'base', pattern: 'src/components/base/**/*' },
        { type: 'features', pattern: 'src/components/features/**/*' },
        { type: 'pages', pattern: 'src/pages/**/*' },
        { type: 'layouts', pattern: 'src/layouts/**/*' },
        { type: 'utils', pattern: 'src/utils/**/*' }
      ]
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-magic-numbers': ['error', { ignore: [-1, 0, 1, 200, 400, 401, 403, 404, 500], ignoreArrayIndexes: true }],
      'unicorn/filename-case': ['error', { case: 'kebabCase', ignore: ['vite-env.d.ts', 'vite.config.ts', 'App.tsx', 'main.tsx'] }],
      'unused-imports/no-unused-imports': 'error',
      'boundaries/element-types': [
        'error',
        {
          default: 'allow',
          rules: [
            { from: 'utils', disallow: ['features', 'pages', 'layouts'] },
            { from: 'base', disallow: ['features', 'pages', 'layouts'] }
          ]
        }
      ]
    },
  },
);
