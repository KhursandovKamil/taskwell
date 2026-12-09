import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useWebSocketListener } from '@modules/websocket/_hooks/useWebSocketListener';
import { authSlice } from '@modules/auth/_slices';
import { notificationsSlice } from '@modules/notifications/_slices';

import { Router } from '@routes/Router';

export const App = () => {
  const dispatch = useDispatch();

  useWebSocketListener();

  const isAuthenticated = useSelector(
    authSlice.selectors.selectIsAuthenticated,
  );
  const initializing = useSelector(authSlice.selectors.selectIsInitializing);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    dispatch(notificationsSlice.actions.fetchUnreadCount());
  }, [dispatch, isAuthenticated]);

  if (initializing) {
    return null;
  }

  return <Router />;
};
