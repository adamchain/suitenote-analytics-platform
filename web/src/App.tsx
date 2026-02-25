import { useState, useEffect } from 'react';
import { isAuthenticated, clearToken } from './api';
import Login from './Login';
import Dashboard from './Dashboard';

export default function App() {
  const [auth, setAuth] = useState(isAuthenticated());

  useEffect(() => {
    const onLogout = () => setAuth(false);
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const handleLogin = () => setAuth(true);
  const handleLogout = () => {
    clearToken();
    setAuth(false);
  };

  if (!auth) return <Login onSuccess={handleLogin} />;
  return <Dashboard onLogout={handleLogout} />;
}
