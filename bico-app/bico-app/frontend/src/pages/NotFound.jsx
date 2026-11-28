import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="container section center">
      <h1>Esta ruta no existe</h1>
      <p className="muted">Parece que te desviaste del camino. Regresa al inicio y vuelve a pedalear.</p>
      <Link to="/" className="btn btn-primario">Ir al inicio</Link>
    </section>
  );
}

export function Prohibido() {
  return (
    <section className="container section center">
      <h1>No tienes acceso a esta pantalla</h1>
      <p className="muted">Tu rol no permite entrar aquí. Si crees que es un error, avisa al administrador.</p>
      <Link to="/" className="btn btn-primario">Ir al inicio</Link>
    </section>
  );
}
