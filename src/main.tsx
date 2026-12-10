import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// A redirect URI do Spotify usa 127.0.0.1; manter a mesma origem garante que o
// sessionStorage (code verifier do PKCE) sobreviva ao redirect do login.
// Só em desenvolvimento, e para um destino fixo (nada da URL atual é reaproveitado).
if (import.meta.env.DEV && window.location.hostname === 'localhost') {
  window.location.replace(`http://127.0.0.1:5173${import.meta.env.BASE_URL}`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
