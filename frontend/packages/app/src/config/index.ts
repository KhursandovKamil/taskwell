export interface ConfigEnvs {
  BASE_API_URL: string;
  WEBSOCKET_BASE_URL: string;
}

declare global {
  const CONFIG_ENVS: ConfigEnvs;
}

export function getConfigValue<K extends keyof ConfigEnvs>(
  envKey: K,
): ConfigEnvs[K] {
  const envs = globalThis as unknown as { CONFIG_ENVS: ConfigEnvs };
  return envs.CONFIG_ENVS[envKey];
}
