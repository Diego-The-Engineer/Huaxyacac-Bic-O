import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { inicioPorRol, useAuth } from '../auth/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = await login(correo.trim(), password);
      navigate(location.state?.from?.pathname ?? inicioPorRol(u.rol), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="form-card" onSubmit={onSubmit} noValidate>
      <h1 style={{ fontSize: '1.6rem' }}>Iniciar sesión</h1>
      <p className="muted">Entra para reservar, revisar tus reservas o atender el mostrador.</p>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div className="field">
        <label htmlFor="correo">Correo electrónico</label>
        <input id="correo" type="email" autoComplete="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button className="btn btn-primario" style={{ width: '100%' }} disabled={enviando || !correo || !password}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
      <p className="center muted" style={{ marginTop: '1rem' }}>
        ¿Aún no tienes cuenta? <Link to="/registro">Regístrate</Link>
      </p>
    </form>
  );
}
