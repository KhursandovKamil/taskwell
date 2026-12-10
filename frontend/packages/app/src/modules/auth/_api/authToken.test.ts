import {
  clearAccessToken,
  getAccessToken,
  getSessionVersion,
  setAccessToken,
} from './authToken';

describe('authToken closure', () => {
  beforeEach(() => {
    clearAccessToken();
  });

  it('getAccessToken returns null on a fresh closure', () => {
    expect(getAccessToken()).toBeNull();
  });

  it('setAccessToken stores the token and getAccessToken returns it', () => {
    setAccessToken('access-token-123');
    expect(getAccessToken()).toBe('access-token-123');
  });

  it('clearAccessToken resets the token to null', () => {
    setAccessToken('access-token-123');
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it('setAccessToken overwrites an existing token', () => {
    setAccessToken('first-token');
    setAccessToken('second-token');
    expect(getAccessToken()).toBe('second-token');
  });

  it('clearAccessToken on an already empty closure is a no-op', () => {
    clearAccessToken();
    expect(getAccessToken()).toBeNull();
  });

  it('does not persist to localStorage or sessionStorage', () => {
    const localStorageSpy = jest.spyOn(Storage.prototype, 'setItem');
    const sessionStorageSpy = jest.spyOn(Storage.prototype, 'setItem');

    setAccessToken('access-token-123');
    getAccessToken();
    clearAccessToken();

    expect(localStorageSpy).not.toHaveBeenCalled();
    expect(sessionStorageSpy).not.toHaveBeenCalled();

    localStorageSpy.mockRestore();
    sessionStorageSpy.mockRestore();
  });
});

describe('session version', () => {
  it('changes when the token is cleared and not when it is replaced', () => {
    const initialVersion = getSessionVersion();

    setAccessToken('refreshed-token');
    expect(getSessionVersion()).toBe(initialVersion);

    clearAccessToken();
    expect(getSessionVersion()).not.toBe(initialVersion);
  });
});
