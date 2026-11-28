import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import BrandMark from './BrandMark.jsx';

const PUBLICOS = [['/', 'Inicio'], ['/catalogo', 'Catálogo'], ['/sucursales', 'Sucursales'], ['/politicas', 'Políticas']];

export default function Layout() {
  const { usuario, logout } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();
  const rol = usuario?.rol;

  const enlaces = [...PUBLICOS];
  if (rol === 'CLIENTE') enlaces.push(['/reservar', 'Reservar'], ['/mis-reservas', 'Mis reservas']);
  if (rol === 'EMPLEADO' || rol === 'ADMINISTRADOR') enlaces.push(['/mostrador', 'Mostrador'], ['/taller', 'Taller']);
  if (rol === 'ADMINISTRADOR') enlaces.push(['/admin', 'Administración'], ['/reportes', 'Reportes']);

  const cerrar = () => { logout(); setAbierto(false); navigate('/'); };

  return (
    <>
      <header className="site-header">
        <div className="container bar">
          <Link to="/" className="brand" onClick={() => setAbierto(false)}>
            <BrandMark />
            <span>
              <span className="brand-nombre">Huaxyacac Bic-O</span>
              <span className="brand-eslogan">Movilidad • Raíz • Cultura</span>
            </span>
          </Link>
          <button className="nav-toggle" aria-expanded={abierto} aria-controls="menu" onClick={() => setAbierto(!abierto)}>
            {abierto ? 'Cerrar' : 'Menú'}
          </button>
          <nav id="menu" className={`nav${abierto ? ' abierto' : ''}`} aria-label="Principal">
            {enlaces.map(([ruta, etiqueta]) => (
              <NavLink key={ruta} to={ruta} end={ruta === '/'} onClick={() => setAbierto(false)}>{etiqueta}</NavLink>
            ))}
            <div className="nav-sesion">
              {usuario ? (
                <>
                  <Link to="/perfil" onClick={() => setAbierto(false)}>Hola, {usuario.nombres.split(' ')[0]}</Link>
                  <span className="chip-rol">{usuario.rol}</span>
                  <button className="link" onClick={cerrar}>Salir</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setAbierto(false)}>Iniciar sesión</Link>
                  <Link to="/registro" className="btn btn-primario" onClick={() => setAbierto(false)}>Crear cuenta</Link>
                </>
              )}
            </div>
          </nav>
        </div>
        <div className="greca-franja" aria-hidden="true" />
      </header>

      <main><Outlet /></main>

      <footer className="site-footer">
        <div className="greca-franja" aria-hidden="true" />
        <div className="container cols">
          <div>
            <h3>Huaxyacac Bic-O</h3>
            <p>Renta de bicicletas en Oaxaca de Juárez. <br /><em>Movilidad • Raíz • Cultura</em></p>
          </div>
          <div>
            <h3>Explora</h3>
            <p><Link to="/catalogo">Catálogo y tarifas</Link><br /><Link to="/sucursales">Sucursales y horarios</Link><br /><Link to="/politicas">Políticas de renta</Link></p>
          </div>
          <div>
            <h3>Sistema</h3>
            <p>SGR-BicO · Proyecto integrador de Bases de Datos y Desarrollo Web.</p>
          </div>
        </div>
        <div className="legal">Hecho con orgullo en Oaxaca · Los pagos de este portal son simulados.</div>
      </footer>
    </>
  );
}
