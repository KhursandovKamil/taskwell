import { renderHook } from '@testing-library/react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { authSlice } from '@modules/auth/_slices/authSlice';
import { useLogout } from './useLogout';

jest.mock('react-redux', () => ({ useDispatch: jest.fn() }));
jest.mock('react-router-dom', () => ({ useNavigate: jest.fn() }));

describe('useLogout', () => {
  it('dispatches logout and navigates to /login', () => {
    const dispatch = jest.fn();
    const navigate = jest.fn();
    (useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
    (useNavigate as jest.Mock).mockReturnValue(navigate);
    const { result } = renderHook(() => useLogout());
    result.current();
    expect(dispatch).toHaveBeenCalledWith(authSlice.actions.logout());
    expect(navigate).toHaveBeenCalledWith('/login', { replace: true });
  });
});
