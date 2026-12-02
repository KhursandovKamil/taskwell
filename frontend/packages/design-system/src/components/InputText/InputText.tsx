import { forwardRef } from 'react';
import { Form } from 'react-bootstrap';

export type InputTextProps = React.ComponentPropsWithRef<typeof Form.Control>;

export const InputText = forwardRef<HTMLInputElement, InputTextProps>(
  (props, ref) => (
    <Form.Control
      ref={ref}
      {...props}
    />
  ),
);

InputText.displayName = 'InputText';
