let accessToken: string | null = null;
let sessionVersion = 0;

export function getAccessToken(): string | null {
  return accessToken;
}

export function getSessionVersion(): number {
  return sessionVersion;
}

export function setAccessToken(token: string): void {
  accessToken = token;
}

export function clearAccessToken(): void {
  accessToken = null;
  sessionVersion += 1;
}
