import { Outlet } from 'react-router-dom';
import { PageLayout } from '@taskwell/ui';

export const AuthLayout = () => (
  <PageLayout>
    <Outlet />
  </PageLayout>
);

AuthLayout.displayName = 'AuthLayout';
