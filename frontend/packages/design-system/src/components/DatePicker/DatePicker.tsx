import { Form } from 'react-bootstrap';

export interface DatePickerProps extends Omit<
  React.ComponentPropsWithRef<typeof Form.Control>,
  'type'
> {
  id?: string;
  label?: string;
}

export const DatePicker = ({
  id,
  label,
  className,
  ...props
}: DatePickerProps) => (
  <>
    {label ? <Form.Label htmlFor={id}>{label}</Form.Label> : null}
    <Form.Control
      id={id}
      type="date"
      className={className}
      {...props}
    />
  </>
);

DatePicker.displayName = 'DatePicker';
