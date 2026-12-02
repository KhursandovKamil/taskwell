import { handleSetTheme } from './themeSaga';
import { themeSlice } from '@modules/themes/_slices';
import { THEMES, findTheme } from '@modules/themes/_consts';

jest.mock('@modules/themes/_consts', () => ({
  THEMES: [
    {
      id: 'dark',
      name: 'Dark',
      className: 'theme-dark',
      cssFile: './dark.css',
      variant: 'dark',
    },
    {
      id: 'light',
      name: 'Light',
      className: 'theme-light',
      cssFile: './light.css',
      variant: 'light',
    },
  ],
  DEFAULT_THEME_ID: 'dark',
  findTheme: jest.fn((themeId: string) => {
    return [
      {
        id: 'dark',
        name: 'Dark',
        className: 'theme-dark',
        cssFile: './dark.css',
        variant: 'dark',
      },
      {
        id: 'light',
        name: 'Light',
        className: 'theme-light',
        cssFile: './light.css',
        variant: 'light',
      },
    ].find((t) => t.id === themeId);
  }),
}));

const mockedFindTheme = findTheme as jest.Mock;

const originalLocalStorage = localStorage;

beforeEach(() => {
  jest.clearAllMocks();
  delete (window as any).localStorage;
  (window as any).localStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  };
});

afterEach(() => {
  (window as any).localStorage = originalLocalStorage;
});

describe('handleSetTheme', () => {
  it('applies theme class and data-theme attribute, then persists to localStorage', () => {
    const theme = {
      id: 'light',
      name: 'Light',
      className: 'theme-light',
      cssFile: './light.css',
      variant: 'light',
    };
    mockedFindTheme.mockReturnValue(theme);

    const removeSpy = jest.spyOn(document.documentElement.classList, 'remove');
    const addSpy = jest.spyOn(document.documentElement.classList, 'add');
    const setAttrSpy = jest.spyOn(document.documentElement, 'setAttribute');
    const setItemSpy = jest.spyOn(localStorage, 'setItem');

    const gen = handleSetTheme(themeSlice.actions.setTheme('light') as any);
    const result = gen.next();

    expect(result.done).toBe(true);

    expect(removeSpy).toHaveBeenCalledWith('theme-dark');
    expect(removeSpy).toHaveBeenCalledWith('theme-light');
    expect(addSpy).toHaveBeenCalledWith('theme-light');
    expect(setAttrSpy).toHaveBeenCalledWith('data-theme', 'light');
    expect(setItemSpy).toHaveBeenCalledWith('taskwell-theme', 'light');

    removeSpy.mockRestore();
    addSpy.mockRestore();
    setAttrSpy.mockRestore();
    setItemSpy.mockRestore();
  });

  it('does nothing when theme is not found', () => {
    mockedFindTheme.mockReturnValue(undefined);

    const addSpy = jest.spyOn(document.documentElement.classList, 'add');
    const setAttrSpy = jest.spyOn(document.documentElement, 'setAttribute');
    const setItemSpy = jest.spyOn(localStorage, 'setItem');

    const gen = handleSetTheme(
      themeSlice.actions.setTheme('nonexistent') as any,
    );
    const result = gen.next();

    expect(result.done).toBe(true);
    expect(addSpy).not.toHaveBeenCalled();
    expect(setAttrSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();

    addSpy.mockRestore();
    setAttrSpy.mockRestore();
    setItemSpy.mockRestore();
  });

  it('handles localStorage errors gracefully (private browsing)', () => {
    const theme = {
      id: 'dark',
      name: 'Dark',
      className: 'theme-dark',
      cssFile: './dark.css',
      variant: 'dark',
    };
    mockedFindTheme.mockReturnValue(theme);

    const setItemSpy = jest
      .spyOn(localStorage, 'setItem')
      .mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });

    const gen = handleSetTheme(themeSlice.actions.setTheme('dark') as any);
    const result = gen.next();

    expect(result.done).toBe(true);
    expect(setItemSpy).toHaveBeenCalledWith('taskwell-theme', 'dark');

    setItemSpy.mockRestore();
  });
});
