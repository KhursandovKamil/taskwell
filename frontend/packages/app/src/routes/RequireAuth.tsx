import { Navigate, useLocation } from 'react-router-dom';
import { getAccessToken } from '@modules/auth/_api/authToken';

export const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();

  if (getAccessToken() === null) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ returnTo: location.pathname }}
      />
    );
  }

  return <>{children}</>;
};

export const RequireGuest = ({ children }: { children: React.ReactNode }) => {
  if (getAccessToken() !== null) {
    return (
      <Navigate
        to="/"
        replace
      />
    );
  }

  return <>{children}</>;
};
