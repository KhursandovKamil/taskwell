import { Form } from 'react-bootstrap';

export interface DatePickerProps
  extends Omit<React.ComponentPropsWithRef<typeof Form.Control>, 'type'> {
  id?: string;
  label?: string;
}

/**
 * Molecule: date picker (native input type="date").
 */
export const DatePicker = ({ id, label, ...props }: DatePickerProps) => (
  <Form.Group controlId={id}>
    {label ? <Form.Label htmlFor={id}>{label}</Form.Label> : null}
    <Form.Control {...props} type="date" />
  </Form.Group>
);
DatePicker.displayName = 'DatePicker';
