// Controlli automatici sul codice. Per ora solo regole che trovano errori veri
// (variabili non dichiarate, doppie dichiarazioni, codice irraggiungibile):
// lo stile verrà uniformato nella fase 2, quando il gioco sarà diviso in moduli.
import html from 'eslint-plugin-html';
import globals from 'globals';

export default [
  { ignores: ['web/vendor/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'dist/**'] },
  {
    files: ['web/**/*.html'],
    plugins: { html },
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-undef': 'error',
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-const-assign': 'error',
      'no-import-assign': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error',
      'no-dupe-else-if': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['web/js/**/*.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-undef': 'error',
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-const-assign': 'error',
      'no-import-assign': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error',
      'no-dupe-else-if': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
    },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.mjs', '*.config.js'],
    languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-undef': 'error', 'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }] },
  },
];
