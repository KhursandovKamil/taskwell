import { Spinner as BootstrapSpinner } from 'react-bootstrap';

export interface SpinnerProps {
  small?: boolean;
  className?: string;
}

export const Spinner = ({ small = false, className }: SpinnerProps) => (
  <BootstrapSpinner
    animation="border"
    size={small ? 'sm' : undefined}
    className={className}
    role="status"
  >
    <span className="visually-hidden">Loading</span>
  </BootstrapSpinner>
);
