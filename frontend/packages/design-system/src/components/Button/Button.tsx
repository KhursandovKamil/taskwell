import { forwardRef } from 'react';
import { Button as BootstrapButton, ButtonProps } from 'react-bootstrap';

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (props, ref) => (
    <BootstrapButton
      ref={ref}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export type { ButtonProps };
