// Map the bare `@minecraft/*` specifiers to the stub files in test/units/mock/,
// so a script under behavior_packs/ can be imported by a unit test on plain Node.
//
// Loaded by test/unit.js through `node --import`. Nothing here touches the addon.
// A relative import without the `.js` extension is left to fail, as in the game:
// addon scripts must write './utils.js', not './utils'.

import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HERE = import.meta.dirname;

const MOCKS = new Map([
   ['@minecraft/server', path.join(HERE, 'mock', 'minecraft-server.js')],
   ['@minecraft/server-ui', path.join(HERE, 'mock', 'minecraft-server-ui.js')],
   ['@minecraft/server-admin', path.join(HERE, 'mock', 'minecraft-server-admin.js')],
]);

registerHooks({
   resolve(specifier, context, nextResolve) {
      const mock = MOCKS.get(specifier);
      if (mock) return { url: pathToFileURL(mock).href, shortCircuit: true };
      return nextResolve(specifier, context);
   },
});
