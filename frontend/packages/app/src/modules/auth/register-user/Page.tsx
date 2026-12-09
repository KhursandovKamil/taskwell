import { useNavigate } from 'react-router-dom';
import { apiClient } from '@api/client';
import type { RegisterUserResponse } from '@modules/auth/_types';

import { RegisterUserForm, type RegisterUserFormData } from '../_ui';

export const RegisterUserPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <RegisterUserForm
        editRole
        initRole="USER"
        onSubmit={async (form: RegisterUserFormData) => {
          await apiClient.post<RegisterUserResponse>(
            '/auth/register-user',
            {
              username: form.username,
              email: form.email,
              password: form.password,
              firstName: form.firstName,
              lastName: form.lastName,
              role: form.role,
            },
            { withCredentials: true },
          );

          navigate('/users');
        }}
      />
    </div>
  );
};

RegisterUserPage.displayName = 'RegisterUserPage';
