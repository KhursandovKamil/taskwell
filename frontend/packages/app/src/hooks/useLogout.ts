import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { authSlice } from '@modules/auth/_slices/authSlice';

export const useLogout = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return useCallback(() => {
    dispatch(authSlice.actions.logout());
    navigate('/login', { replace: true });
  }, [dispatch, navigate]);
};
