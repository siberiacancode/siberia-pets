import { eslint } from '@siberiacancode/eslint';

export default eslint(
  {
    typescript: 'engine',
    react: true,
    ignores: [
      '**/dist/**',
      '**/out/**',
      'packages/core/src/species-data.ts',
      'packages/core/src/scenes.ts'
    ]
  },
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    rules: { 'unicorn/number-literal-case': ['error', { hexadecimalValue: 'lowercase' }] }
  }
);
