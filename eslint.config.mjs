// ESLint flat config for the test tools in test/ and for the addon
// scripts in behavior_packs/ (every pack, see the second block below).
//
// Run: npx eslint test/unit.js test/*.js test/units
//      npm run lint
//
// Only three correctness rules are on. They catch the static errors a
// syntax check cannot see: a name that is never declared, a declared
// name that is never used, and a name that is reassigned by mistake.
// Style rules stay off on purpose, so old files need no reformatting.

export default [
   {
      ignores: ['node_modules/**', 'temp/**', 'test/*-data/**'],
   },
   {
      files: ['test/*.js', 'test/units/**/*.js', 'test/units/**/*.mjs'],
      // test/unit.js is CommonJS; everything under test/units/ is an ES module.
      languageOptions: {
         ecmaVersion: 'latest',
         globals: {
            // Node.js globals used by the runner and the tests.
            console: 'readonly',
            process: 'readonly',
            require: 'readonly',
            module: 'writable',
            __dirname: 'readonly',
            __filename: 'readonly',
            exports: 'writable',
            Buffer: 'readonly',
            setTimeout: 'readonly',
            clearTimeout: 'readonly',
            setInterval: 'readonly',
            clearInterval: 'readonly',
            setImmediate: 'readonly',
            clearImmediate: 'readonly',
            queueMicrotask: 'readonly',
            URL: 'readonly',
            URLSearchParams: 'readonly',
            performance: 'readonly',
            fetch: 'readonly',
            AbortController: 'readonly',
            AbortSignal: 'readonly',
         },
      },
      rules: {
         'no-undef': 'error',
         'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
         'no-redeclare': 'error',
      },
   },
   {
      // Addon scripts (every pack): ES modules, same three correctness
      // rules. The obfuscated elytra helpers are excluded: generated code
      // that must not be edited or reformatted (see AGENTS.md section 6).
      files: ['behavior_packs/**/*.js'],
      ignores: ['behavior_packs/ArmoredElytras (Addon)/scripts/elytra/**'],
      languageOptions: {
         ecmaVersion: 'latest',
         sourceType: 'module',
         globals: {
            console: 'readonly',
         },
      },
      rules: {
         'no-undef': 'error',
         'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', ignoreRestSiblings: true }],
         'no-redeclare': 'error',
      },
   },
];
