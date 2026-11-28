import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

/** Si no hay sesión -> /login. Si el rol no alcanza -> /prohibido. */
export default function ProtectedRoute({ roles, children }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();
  if (cargando) return <p className="container section">Cargando…</p>;
  if (!usuario) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(usuario.rol)) return <Navigate to="/prohibido" replace />;
  return children;
}
