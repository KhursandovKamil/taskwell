import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { ThemeProvider, ThemeContext } from './ThemeProvider';
import { themeSlice } from '@modules/themes/_slices';
import type { Theme } from '@modules/themes/_types';

// Mock CSS imports
jest.mock('../../_styles/dark.css', () => {});
jest.mock('../../_styles/light.css', () => {});
jest.mock('../../_styles/nord.css', () => {});
jest.mock('../../_styles/solarized-dark.css', () => {});
jest.mock('../../_styles/solarized-light.css', () => {});
jest.mock('../../_styles/dracula.css', () => {});
jest.mock('../../_styles/rose-pine-moon.css', () => {});
jest.mock('../../_styles/bootstrap-theme-overrides.css', () => {});

const originalLocalStorage = localStorage;

beforeEach(() => {
  jest.clearAllMocks();
  delete (window as any).localStorage;
  (window as any).localStorage = {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  };
});

afterEach(() => {
  cleanup();
  (window as any).localStorage = originalLocalStorage;
});

let capturedContext: { theme: Theme; setTheme: (id: string) => void; availableThemes: Theme[] } | null = null;

const ContextConsumer = () => (
  <ThemeContext.Consumer>
    {(value) => {
      capturedContext = value;
      return <div data-testid="child">child</div>;
    }}
  </ThemeContext.Consumer>
);

// Simple reducer that handles setTheme so state actually updates
const themeReducer = (state: any = { themeId: 'dark' }, action: any) => {
  if (action.type === themeSlice.actions.setTheme.type) {
    return { themeId: action.payload };
  }
  return state;
};

const makeStore = (initialThemeId: string = 'dark') => {
  return configureStore({
    reducer: {
      '@themes/theme': themeReducer,
    },
    preloadedState: {
      '@themes/theme': { themeId: initialThemeId },
    },
  } as any);
};

const renderWithProvider = (initialThemeId: string = 'dark') => {
  const store = makeStore(initialThemeId);
  return render(
    <Provider store={store}>
      <ThemeProvider>
        <ContextConsumer />
      </ThemeProvider>
    </Provider>
  );
};

describe('ThemeProvider', () => {
  beforeEach(() => {
    capturedContext = null;
  });

  it('provides theme context with default theme', async () => {
    renderWithProvider();
    expect(capturedContext).not.toBeNull();
    expect(capturedContext!.theme.id).toBe('dark');
  });

  it('reads theme from localStorage when available', async () => {
    const mockGetItem = (window as any).localStorage.getItem as jest.Mock;
    mockGetItem.mockReturnValue('light');

    renderWithProvider();

    await waitFor(() => {
      expect(capturedContext!.theme.id).toBe('light');
    });
  });

  it('falls back to default theme when localStorage has invalid theme', async () => {
    const mockGetItem = (window as any).localStorage.getItem as jest.Mock;
    mockGetItem.mockReturnValue('nonexistent-theme');

    renderWithProvider();

    await waitFor(() => {
      expect(capturedContext!.theme.id).toBe('dark');
    });
  });

  it('updates theme context when setTheme is called', async () => {
    renderWithProvider();

    await waitFor(() => {
      expect(capturedContext).not.toBeNull();
    });

    capturedContext!.setTheme('light');

    await waitFor(() => {
      expect(capturedContext!.theme.id).toBe('light');
    });
  });

  it('provides availableThemes in context value', () => {
    renderWithProvider();
    expect(capturedContext).not.toBeNull();
    expect(capturedContext!.availableThemes.length).toBeGreaterThan(0);
  });
});
