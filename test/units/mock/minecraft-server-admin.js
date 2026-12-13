// Stub of @minecraft/server-admin for unit tests.
// API names are the ones in node_modules/@minecraft/server-admin/index.d.ts
// (see api-from-node-modules.js: loadServerAdminExports). The real module
// only works on a dedicated server (BDS), so every call here just records
// what it was asked to do and returns nothing.

const calls = [];

export function kickPlayer(player, reason) {
   calls.push({ fn: 'kickPlayer', player, reason });
}

export function transferPlayer(player, host, port) {
   calls.push({ fn: 'transferPlayer', player, host, port });
}

// Test-only helpers live under __test only, so the module exports match
// node_modules/@minecraft/server-admin/index.d.ts exactly (plus __test).
export const __test = Object.freeze({
   getCalls() { return calls.slice(); },
   reset() { calls.length = 0; },
});
