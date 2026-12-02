import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { notify } from '../_utils/websocketSubscriptions';
import { useWebSocketEvent } from './useWebSocketEvent';

function EventCounter({
  eventName,
  testId,
}: {
  eventName: string | undefined;
  testId: string;
}) {
  const [count, setCount] = useState(0);
  useWebSocketEvent(eventName, (data) => {
    setCount((current) => current + 1);
  });
  return <div data-testid={testId}>{count}</div>;
}

describe('useWebSocketEvent', () => {
  it('notifies only subscribers of the matching event', () => {
    render(
      <>
        <EventCounter
          eventName="task:updated"
          testId="updated"
        />
        <EventCounter
          eventName="task:deleted"
          testId="deleted"
        />
      </>,
    );

    act(() => notify('task:updated', { id: 1 }));

    expect(screen.getByTestId('updated')).toHaveTextContent('1');
    expect(screen.getByTestId('deleted')).toHaveTextContent('0');

    act(() => notify('task:deleted', { id: 2 }));

    expect(screen.getByTestId('updated')).toHaveTextContent('1');
    expect(screen.getByTestId('deleted')).toHaveTextContent('1');
  });

  it('notifies a global subscriber (no event name) for every event', () => {
    render(
      <EventCounter
        eventName={undefined}
        testId="global"
      />,
    );

    act(() => notify('task:updated', { a: 1 }));
    act(() => notify('other:event', { b: 2 }));

    expect(screen.getByTestId('global')).toHaveTextContent('2');
  });

  it('stops delivering after the component unmounts', () => {
    const { unmount } = render(
      <EventCounter
        eventName="task:updated"
        testId="mounted"
      />,
    );
    const element = screen.getByTestId('mounted');

    act(() => notify('task:updated', { id: 1 }));
    expect(element).toHaveTextContent('1');

    unmount();
    act(() => notify('task:updated', { id: 2 }));
    expect(element).toHaveTextContent('1');
  });
});
