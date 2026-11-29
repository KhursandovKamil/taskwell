// Ensures the `@ui` import alias resolves to the design-system package.
//
// TypeScript resolves `@ui` through node_modules: packages/app/node_modules/@ui
// is symlinked here to packages/design-system (the real package). Node/tsc do not validate
// package-name equality, so this works although the package is named
// @taskwell/ui. rspack resolves `@ui` through this node_modules symlink
// (like webpack) and through the explicit alias in packages/app/rspack.config.js,
// so the former Parcel custom resolver (.parcel-ui-resolver.js) is no longer needed.
'use strict';

const fs = require('fs');
const path = require('path');

const appDir = path.resolve(__dirname, '..', 'packages/app');
const link = path.resolve(appDir, 'node_modules', '@ui');
const target = path.resolve(appDir, '..', 'packages/design-system');

fs.mkdirSync(appDir, { recursive: true });

try {
  fs.rmSync(link, { recursive: true, force: true });
} catch (e) {
  // ignore
}

// `path.relative` is lexical; if any path component is itself a symlink the
// kernel resolves the symlink target differently, so verify and fall back to
// the empirically-correct relative target.
let symlinkTarget = path.relative(path.dirname(link), target);
try {
  fs.realpathSync(path.resolve(path.dirname(link), symlinkTarget));
} catch (e) {
  symlinkTarget = '../../../packages/design-system';
}

fs.symlinkSync(symlinkTarget, link, 'dir');
console.log('[ensure-ui-alias] packages/app/node_modules/@ui -> packages/design-system');
