import { Button, Dropdown } from '@ui';

import { useTheme } from '../themes';

/**
 * Molecule: theme switcher.
 *
 * Dropdown listing every theme registered in the theme registry. Picking a
 * theme switches the document-root theme class instantly and persists the
 * choice via ThemeProvider (localStorage).
 */
export const ThemeSwitcher = () => {
  const { theme, setTheme, availableThemes } = useTheme();

  return (
    <Dropdown>
      <Dropdown.Toggle as={Button} variant="outline" size="sm">
        {theme.name}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {availableThemes.map((t) => (
          <Dropdown.Item
            key={t.id}
            onClick={() => setTheme(t.id)}
            active={t.id === theme.id}
          >
            {t.name}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
};

ThemeSwitcher.displayName = 'ThemeSwitcher';
