// @ui design-system entry point.
//
// Bootstrap CSS is required by react-bootstrap components and Bootstrap Icons CSS
// by the Icon atom. Both are imported here so consumers of @ui only ever import
// component modules.
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';

export { Button } from './components/Button';
export type { ButtonProps } from './components/Button';
export { Icon } from './components/Icon';
export type { IconProps } from './components/Icon';
export { InputText } from './components/InputText';
export type { InputTextProps } from './components/InputText';
export { TextArea } from './components/TextArea';
export type { TextAreaProps } from './components/TextArea';
export { Form } from './components/Form';
export type { FormFieldProps } from './components/Form';
export { Table } from './components/Table';
export type { TableProps } from './components/Table';
export { ContextMenu } from './components/ContextMenu';
export type { ContextMenuProps, MenuItem } from './components/ContextMenu';
export { Dropdown } from './components/Dropdown';
export type { DropdownProps } from './components/Dropdown';
export { DatePicker } from './components/DatePicker';
export type { DatePickerProps } from './components/DatePicker';
export { PageLayout } from './components/PageLayout';
export type { PageLayoutProps } from './components/PageLayout';
export { Modal } from './components/Modal';
export type { ModalProps } from './components/Modal';
export { SidePopup } from './components/SidePopup';
export type { SidePopupProps } from './components/SidePopup';
export { Badge } from './components/Badge';
export type { BadgeProps } from './components/Badge';

// TanStack Form is owned by this package (see frontend spec, ticket 02 notes).
// Re-exported so the application can build forms on top of @ui in later tickets.
export { useForm } from '@tanstack/react-form';
