import { notify, subscribe } from './websocketSubscriptions';

describe('websocketSubscriptions', () => {
  it('delivers only to handlers subscribed to the matching event', () => {
    const taskUpdated = jest.fn();
    const taskDeleted = jest.fn();
    const unsubscribeUpdated = subscribe('task:updated', taskUpdated);
    const unsubscribeDeleted = subscribe('task:deleted', taskDeleted);

    notify('task:updated', { id: 1 });
    notify('task:deleted', { id: 2 });

    expect(taskUpdated).toHaveBeenCalledTimes(1);
    expect(taskUpdated).toHaveBeenCalledWith({ id: 1 });
    expect(taskDeleted).toHaveBeenCalledTimes(1);
    expect(taskDeleted).toHaveBeenCalledWith({ id: 2 });

    unsubscribeUpdated();
    unsubscribeDeleted();
  });

  it('delivers every event to global subscribers registered with no event name', () => {
    const globalHandler = jest.fn();
    const namedHandler = jest.fn();
    const unsubscribeGlobal = subscribe(undefined, globalHandler);
    const unsubscribeNamed = subscribe('task:updated', namedHandler);

    notify('task:updated', { a: 1 });
    notify('other:event', { b: 2 });
    notify(undefined, { c: 3 });

    expect(globalHandler).toHaveBeenCalledTimes(3);
    expect(globalHandler).toHaveBeenNthCalledWith(1, { a: 1 });
    expect(globalHandler).toHaveBeenNthCalledWith(2, { b: 2 });
    expect(globalHandler).toHaveBeenNthCalledWith(3, { c: 3 });
    expect(namedHandler).toHaveBeenCalledTimes(1);
    expect(namedHandler).toHaveBeenCalledWith({ a: 1 });

    unsubscribeGlobal();
    unsubscribeNamed();
  });

  it('stops delivery after unsubscribe', () => {
    const handler = jest.fn();
    const unsubscribe = subscribe('task:updated', handler);

    notify('task:updated', { id: 1 });
    expect(handler).toHaveBeenCalledTimes(1);

    unsubscribe();
    notify('task:updated', { id: 2 });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('fires all handlers registered for the same event', () => {
    const handlerA = jest.fn();
    const handlerB = jest.fn();
    const unsubscribeA = subscribe('task:updated', handlerA);
    const unsubscribeB = subscribe('task:updated', handlerB);

    notify('task:updated', 'payload');

    expect(handlerA).toHaveBeenCalledWith('payload');
    expect(handlerB).toHaveBeenCalledWith('payload');

    unsubscribeA();
    unsubscribeB();
  });

  it('keeps delivering when a subscriber throws', () => {
    const failing = jest.fn(() => {
      throw new Error('boom');
    });
    const healthy = jest.fn();
    const unsubscribeFailing = subscribe('task:updated', failing);
    const unsubscribeHealthy = subscribe('task:updated', healthy);

    expect(() => notify('task:updated', 'x')).not.toThrow();
    expect(failing).toHaveBeenCalledWith('x');
    expect(healthy).toHaveBeenCalledWith('x');

    unsubscribeFailing();
    unsubscribeHealthy();
  });

  it('keeps global delivery working when a named subscriber throws', () => {
    const failing = jest.fn(() => {
      throw new Error('boom');
    });
    const globalHandler = jest.fn();
    const unsubscribeFailing = subscribe('task:updated', failing);
    const unsubscribeGlobal = subscribe(undefined, globalHandler);

    expect(() => notify('task:updated', 'x')).not.toThrow();
    expect(globalHandler).toHaveBeenCalledWith('x');

    unsubscribeFailing();
    unsubscribeGlobal();
  });
});
