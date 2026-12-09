import '@testing-library/jest-dom';
import {
  render,
  screen,
  fireEvent,
  cleanup,
  waitFor,
} from '@testing-library/react';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  afterEach(cleanup);

  it('renders the child and hides the tooltip initially', () => {
    render(
      <Tooltip content="TODO">
        <span>Target</span>
      </Tooltip>,
    );
    expect(screen.getByText('Target')).toBeInTheDocument();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  it('shows the content on hover and hides it on leave', async () => {
    render(
      <Tooltip content="TODO">
        <span>Target</span>
      </Tooltip>,
    );
    fireEvent.mouseOver(screen.getByText('Target'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('TODO');
    fireEvent.mouseOut(screen.getByText('Target'));
    await waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull());
  });

  it('shows the content on focus', async () => {
    render(
      <Tooltip content="Hint">
        <button type="button">Target</button>
      </Tooltip>,
    );
    fireEvent.focus(screen.getByText('Target'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Hint');
  });
});
