import { Button, Dropdown } from '@taskwell/ui';
import { useTheme } from '@modules/themes';

export const ThemeSwitcher = () => {
  const { theme, setTheme, availableThemes } = useTheme();

  return (
    <Dropdown>
      <Dropdown.Toggle
        as={Button}
        variant="outline"
      >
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
