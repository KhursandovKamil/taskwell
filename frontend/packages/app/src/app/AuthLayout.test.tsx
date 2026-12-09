import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthLayout } from './AuthLayout';

jest.mock('@taskwell/ui', () => ({
  PageLayout: ({ header, children }: any) => (
    <div>
      {header ? <header>{header}</header> : null}
      <main>{children}</main>
    </div>
  ),
}));

describe('AuthLayout', () => {
  it('renders the nested route content without a header', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route
              path="/login"
              element={<div>login content</div>}
            />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('login content')).toBeInTheDocument();
    expect(container.querySelector('header')).toBeNull();
  });
});
