import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './MainLayout';

jest.mock('@/app/AppHeader', () => ({
  AppHeader: () => <div data-testid="app-header" />,
}));
jest.mock('@modules/tasks/details/TaskPopup', () => ({
  TaskPopup: () => null,
}));
jest.mock('@modules/websocket/_ui', () => ({
  ToastStack: () => null,
}));

jest.mock('@taskwell/ui', () => ({
  PageLayout: ({ header, children }: any) => (
    <div>
      {header ? <header>{header}</header> : null}
      <main>{children}</main>
    </div>
  ),
}));

describe('MainLayout', () => {
  it('renders the app header with nested route content', () => {
    const store = configureStore({ reducer: () => ({}) });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={['/tasks']}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route
                path="/tasks"
                element={<div>tasks content</div>}
              />
            </Route>
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    expect(screen.getByTestId('app-header')).toBeInTheDocument();
    expect(screen.getByText('tasks content')).toBeInTheDocument();
  });
});
