import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import unicorn from 'eslint-plugin-unicorn';
import unusedImports from 'eslint-plugin-unused-imports';
import boundaries from 'eslint-plugin-boundaries';

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.ts'],
    plugins: {
      unicorn,
      'unused-imports': unusedImports,
      boundaries,
    },
    settings: {
      'boundaries/elements': [
        { type: 'common', pattern: 'src/common/**/*' },
        { type: 'modules', pattern: 'src/modules/**/*' }
      ]
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-magic-numbers': ['error', { ignore: [-1, 0, 1, 200, 400, 401, 403, 404, 500], ignoreArrayIndexes: true }],
      'unicorn/filename-case': ['error', { case: 'kebabCase', ignore: ['main.ts', 'app.module.ts', 'app.controller.ts', 'app.service.ts', 'typeorm.config.ts', 'app.config.ts'] }],
      'unused-imports/no-unused-imports': 'error',
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          policies: [
            {
              from: { element: { type: 'common' } },
              disallow: [{ to: { element: { type: 'modules' } } }]
            }
          ]
        }
      ]
    },
  },
);
