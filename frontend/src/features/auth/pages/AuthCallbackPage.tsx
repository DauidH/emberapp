import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function AuthCallbackPage() {
  const { loginWithTokens } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accessToken = params.get('accessToken');
    const refreshToken = params.get('refreshToken');

    if (!accessToken || !refreshToken) {
      setError('Faltan tokens en la respuesta de Google');
      return;
    }

    loginWithTokens(accessToken, refreshToken)
      .then(() => {
        window.location.replace('/app');
      })
      .catch(() => setError('No se pudo completar el inicio de sesión'));
  }, [loginWithTokens]);

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p className="text-red-600">{error}</p>
        <Link to="/login" className="text-ember-700 underline">
          Volver al login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-gray-500">Completando inicio de sesión...</p>
    </div>
  );
}
