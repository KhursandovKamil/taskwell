import '@testing-library/jest-dom';
import { render, screen, cleanup } from '@testing-library/react';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  afterEach(cleanup);

  it('announces loading at the regular size by default', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(screen.getByRole('status')).not.toHaveClass('spinner-border-sm');
  });

  it('renders the small form', () => {
    render(<Spinner small />);
    expect(screen.getByRole('status')).toHaveClass('spinner-border-sm');
  });
});
