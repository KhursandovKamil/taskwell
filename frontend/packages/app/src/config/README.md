# Config Module

## How `globalThis.CONFIG_ENVS` is defined

At build time, `rspack.config.js` loads `packages/app/.env` into `process.env` using `dotenv.config()`. It then builds a `CONFIG_ENVS` object from every defined `process.env` key and exposes it to the browser bundle through rspack's `DefinePlugin`:

```js
new DefinePlugin({
  'globalThis.CONFIG_ENVS': JSON.stringify(configEnvs),
});
```

As a result, `globalThis.CONFIG_ENVS` is a global object holding all environment variables at runtime. No `import.meta.env` is used.

## How to use `getConfigValue(envKey)`

Import `getConfigValue` from `@config` and pass a key from `ConfigEnvs`. The value is returned directly from `globalThis.CONFIG_ENVS`.

```ts
import { getConfigValue } from '@config';

const BASE_API_URL = getConfigValue('BASE_API_URL');
```

## Mandatory keys, no fallbacks

All env keys are mandatory and always present at build time. `getConfigValue` performs no null-check, no fallback, and throws nothing. Access env values directly.
