import { forwardRef } from 'react';
import { Button as BootstrapButton, ButtonProps } from 'react-bootstrap';

/**
 * Atom: Bootstrap-styled button.
 * Wraps react-bootstrap internally.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => (
  <BootstrapButton ref={ref} {...props} />
));
Button.displayName = 'Button';

export type { ButtonProps };
