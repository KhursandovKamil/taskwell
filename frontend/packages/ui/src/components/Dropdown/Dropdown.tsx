import {
  Dropdown as BootstrapDropdown,
  DropdownToggle as BootstrapDropdownToggle,
  DropdownMenu as BootstrapDropdownMenu,
  DropdownItem as BootstrapDropdownItem,
} from 'react-bootstrap';

/**
 * Molecule: dropdown. Wraps react-bootstrap's Dropdown internally,
 * exposing Toggle/Menu/Item as statics.
 */
export type DropdownProps = React.ComponentPropsWithRef<typeof BootstrapDropdown>;

const Dropdown = Object.assign(BootstrapDropdown, {
  Toggle: BootstrapDropdownToggle,
  Menu: BootstrapDropdownMenu,
  Item: BootstrapDropdownItem,
}) as typeof BootstrapDropdown & {
  Toggle: typeof BootstrapDropdownToggle;
  Menu: typeof BootstrapDropdownMenu;
  Item: typeof BootstrapDropdownItem;
};

export { Dropdown };
