# Design System — `@taskwell/ui`

Shared component library for the Taskwell SPA, wrapping [react-bootstrap](https://react-bootstrap.github.io/) and [Bootstrap Icons](https://icons.getbootstrap.com/), styled with Tailwind CSS.

Published as a pnpm workspace package (`@taskwell/ui`), resolved automatically — no symlink or custom rspack alias is required.

## Exports (from `src/index.ts`)

| Export                                        | Description                             |
| --------------------------------------------- | --------------------------------------- |
| `Button`, `ButtonProps`                       | Bootstrap button                        |
| `Icon`, `IconProps`                           | Bootstrap icon                          |
| `InputText`, `InputTextProps`                 | Text input                              |
| `TextArea`, `TextAreaProps`                   | Multi-line text input                   |
| `Form`, `FormFieldProps`                      | Form wrapper                            |
| `Table`, `TableProps`                         | Data table                              |
| `ContextMenu`, `ContextMenuProps`, `MenuItem` | Context menu                            |
| `Dropdown`, `DropdownProps`                   | Dropdown                                |
| `DatePicker`, `DatePickerProps`               | Date picker                             |
| `PageLayout`, `PageLayoutProps`               | App shell layout                        |
| `Modal`, `ModalProps`                         | Modal dialog                            |
| `SidePopup`, `SidePopupProps`                 | Side panel popup                        |
| `Badge`, `BadgeProps`                         | Status badge                            |
| `Header`, `HeaderProps`                       | App header                              |
| `Tooltip`, `TooltipProps`                     | Hover/focus tooltip around a child      |
| `Spinner`, `SpinnerProps`                     | Loading indicator, optionally `small`   |
| `useForm`                                     | Re-exported from `@tanstack/react-form` |

## Scripts

| Script               | What it does   |
| -------------------- | -------------- |
| `pnpm run typecheck` | `tsc --noEmit` |
| `pnpm run build`     | Runs typecheck |

## Usage

Components are imported from `@taskwell/ui`:

```tsx
import { Button, InputText, Badge } from '@taskwell/ui';
```

The design system depends on `react`, `react-dom`, `react-bootstrap`, `bootstrap`,
`bootstrap-icons`, and `@tanstack/react-form`. Peer dependencies: `react`, `react-dom`.
