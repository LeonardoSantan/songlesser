import { useEffect, useState } from 'react';
import { handleCallback, isLoggedIn, logout as apiLogout, startLogin } from '../api/spotify';
import { CALLBACK_PATH } from '../config';

export type AuthStatus = 'checking' | 'logged-out' | 'logged-in' | 'error';

export function useSpotifyAuth() {
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.pathname === CALLBACK_PATH) {
      const code = url.searchParams.get('code');
      const authError = url.searchParams.get('error');
      window.history.replaceState(null, '', import.meta.env.BASE_URL);
      if (authError) {
        // o retorno do OAuth chega pela URL (sistema externo) e só é lido após a montagem
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setError(`Login recusado: ${authError}`);
        setStatus('error');
        return;
      }
      if (code) {
        handleCallback(code)
          .then(() => setStatus('logged-in'))
          .catch((e: Error) => {
            setError(e.message);
            setStatus('error');
          });
        return;
      }
    }
    setStatus(isLoggedIn() ? 'logged-in' : 'logged-out');
  }, []);

  return {
    status,
    error,
    login: startLogin,
    logout: () => {
      apiLogout();
      setStatus('logged-out');
    },
  };
}
