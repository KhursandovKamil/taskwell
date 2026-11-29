// Parcel resolver plugin mapping the `@ui` import alias to the design-system
// package source. `@ui` is not a valid npm package name (scopes require
// `@scope/name`), so it cannot resolve through node_modules/package resolution;
// this alias is consulted before the default resolver.
//
// Exported as `{ [Symbol.for('parcel-plugin-config')]: resolver }`, the plugin
// convention Parcel expects. It avoids `require()` entirely because Parcel
// intercepts module resolution inside plugins and cannot resolve Node builtins
// such as "path".
const CONFIG = Symbol.for('parcel-plugin-config');
const UI_ROOT = __dirname + '/../../packages/design-system/src';

const resolver = {
  resolve({specifier}) {
    if (specifier === '@ui') {
      return {filePath: UI_ROOT + '/index.ts'};
    }
    if (specifier.startsWith('@ui/') && specifier.length > 4) {
      return {filePath: UI_ROOT + '/' + specifier.slice('@ui/'.length)};
    }
    return null;
  },
};

module.exports = {[CONFIG]: resolver};
