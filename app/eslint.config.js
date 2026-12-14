import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist', 'dev-dist', 'coverage', 'node_modules'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      boundaries,
      'react-hooks': reactHooks,
    },
    settings: {
      'boundaries/include': ['src/**/*'],
      'boundaries/elements': [
        { type: 'models', pattern: 'src/models/**/*', mode: 'file' },
        { type: 'logic', pattern: 'src/logic/**/*', mode: 'file' },
        { type: 'wire', pattern: 'src/wire/**/*', mode: 'file' },
        { type: 'adapters', pattern: 'src/adapters/**/*', mode: 'file' },
        { type: 'controllers', pattern: 'src/controllers/**/*', mode: 'file' },
        { type: 'diplomat-out', pattern: 'src/diplomat/*_out.ts', mode: 'file' },
        { type: 'diplomat-ui', pattern: 'src/diplomat/ui_in/**/*', mode: 'file' },
        { type: 'diplomat-vision', pattern: 'src/diplomat/vision_in/**/*', mode: 'file' },
        { type: 'entry', pattern: 'src/main.tsx', mode: 'file' },
      ],
      'import/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'boundaries/no-unknown': 'error',
      'boundaries/element-types': [
        'error',
        {
          default: 'disallow',
          rules: [
            { from: 'models', allow: ['models'] },
            { from: 'logic', allow: ['models', 'logic'] },
            { from: 'wire', allow: ['wire'] },
            { from: 'adapters', allow: ['models', 'wire', 'adapters'] },
            {
              from: 'controllers',
              allow: ['models', 'logic', 'wire', 'adapters', 'controllers', 'diplomat-out'],
            },
            { from: 'diplomat-out', allow: ['models', 'wire', 'diplomat-out'] },
            {
              from: 'diplomat-ui',
              allow: ['models', 'adapters', 'controllers', 'diplomat-ui'],
            },
            {
              from: 'diplomat-vision',
              allow: ['models', 'wire', 'adapters', 'controllers', 'diplomat-vision'],
            },
            {
              from: 'entry',
              allow: ['diplomat-ui', 'diplomat-vision', 'diplomat-out', 'controllers'],
            },
          ],
        },
      ],
    },
  },
);
