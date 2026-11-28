import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api/endpoints.js';

function esMayorDeEdad(fechaStr) {
  if (!fechaStr) return false;
  const hoy = new Date();
  const nac = new Date(`${fechaStr}T00:00:00`);
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) {
    edad--;
  }
  return edad >= 18;
}

export default function Registro() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [paises, setPaises] = useState([]);
  const [tiposId, setTiposId] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: '',
    fechaNacimiento: '',
    idPais: '',
    password: '',
    confirmarPassword: '',
    idTipoIdentificacion: '',
    numeroIdentificacion: '',
    contactoNombre: '',
    contactoApellidos: '',
    contactoParentesco: '',
    contactoTelefono: '',
  });

  useEffect(() => {
    let activo = true;
    Promise.all([api.paises(), api.identificaciones()])
      .then(([listaPaises, listaTipos]) => {
        if (!activo) return;
        setPaises(listaPaises || []);
        setTiposId(listaTipos || []);
        setForm((prev) => ({
          ...prev,
          idPais: listaPaises?.[0]?.id ? String(listaPaises[0].id) : '',
          idTipoIdentificacion: listaTipos?.[0]?.id ? String(listaTipos[0].id) : '',
        }));
      })
      .catch(() => {
        if (activo) setError('No se pudieron cargar los catálogos de países e identificaciones.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  };

  const validar = () => {
    if (!form.nombres.trim() || !form.apellidos.trim()) {
      return 'Ingresa tu nombre(s) y apellidos.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (!form.telefono.trim()) {
      return 'Ingresa un teléfono de contacto.';
    }
    if (!esMayorDeEdad(form.fechaNacimiento)) {
      return 'Debes ser mayor de 18 años para crear una cuenta y rentar bicicletas.';
    }
    if (!form.idPais) {
      return 'Selecciona tu país de origen.';
    }
    if (form.password.length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (form.password !== form.confirmarPassword) {
      return 'Las contraseñas no coinciden.';
    }
    if (!form.idTipoIdentificacion || !form.numeroIdentificacion.trim()) {
      return 'Selecciona el tipo e ingresa el número de identificación.';
    }
    if (!form.contactoNombre.trim() || !form.contactoParentesco.trim() || !form.contactoTelefono.trim()) {
      return 'Completa los datos obligatorios del contacto de emergencia.';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errValidacion = validar();
    if (errValidacion) {
      setError(errValidacion);
      return;
    }

    setEnviando(true);
    setError('');

    try {
      const payload = {
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        correo: form.correo.trim().toLowerCase(),
        telefono: form.telefono.trim(),
        password: form.password,
        fechaNacimiento: form.fechaNacimiento,
        idPais: Number(form.idPais),
        idTipoIdentificacion: Number(form.idTipoIdentificacion),
        numeroIdentificacion: form.numeroIdentificacion.trim().toUpperCase(),
        contactoNombre: form.contactoNombre.trim(),
        contactoApellidos: form.contactoApellidos.trim() || null,
        contactoParentesco: form.contactoParentesco.trim(),
        contactoTelefono: form.contactoTelefono.trim(),
      };

      await api.registro(payload);

      const sesion = await api.login({
        correo: payload.correo,
        password: form.password,
      });

      if (login.length === 1) {
        login(sesion);
      } else {
        login(sesion.token, sesion.usuario);
      }

      navigate('/reservar');
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo completar el registro. Verifica tus datos.');
    } finally {
      setEnviando(false);
    }
  };

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  };

  return (
    <>
      <PageHeader
        titulo="Crear cuenta"
        subtitulo="Regístrate con tus datos, una identificación y un contacto de emergencia."
      />

      <div className="container" style={{ maxWidth: '820px', margin: '0 auto 3rem' }}>
        <form onSubmit={handleSubmit} className="card" noValidate>
          {error && (
            <div
              role="alert"
              style={{
                backgroundColor: '#fdecea',
                color: '#6e1922',
                border: '1px solid #6e1922',
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                marginBottom: '1.25rem',
                fontWeight: 500,
              }}
            >
              {error}
            </div>
          )}

          <h3>1. Datos personales</h3>
          <div style={gridStyle}>
            <div>
              <label htmlFor="nombres">Nombre(s) *</label>
              <input id="nombres" name="nombres" type="text" value={form.nombres} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="apellidos">Apellidos *</label>
              <input id="apellidos" name="apellidos" type="text" value={form.apellidos} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="correo">Correo electrónico *</label>
              <input id="correo" name="correo" type="email" value={form.correo} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="telefono">Teléfono *</label>
              <input id="telefono" name="telefono" type="tel" placeholder="+52 951 000 0000" value={form.telefono} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="fechaNacimiento">Fecha de nacimiento *</label>
              <input id="fechaNacimiento" name="fechaNacimiento" type="date" value={form.fechaNacimiento} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="idPais">País de origen *</label>
              <select id="idPais" name="idPais" value={form.idPais} onChange={handleChange} disabled={cargando} required>
                {paises.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h3>2. Seguridad de la cuenta</h3>
          <div style={gridStyle}>
            <div>
              <label htmlFor="password">Contraseña (mín. 6 caracteres) *</label>
              <input id="password" name="password" type="password" value={form.password} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="confirmarPassword">Confirmar contraseña *</label>
              <input id="confirmarPassword" name="confirmarPassword" type="password" value={form.confirmarPassword} onChange={handleChange} required />
            </div>
          </div>

          <h3>3. Identificación oficial</h3>
          <div style={gridStyle}>
            <div>
              <label htmlFor="idTipoIdentificacion">Tipo de identificación *</label>
              <select
                id="idTipoIdentificacion"
                name="idTipoIdentificacion"
                value={form.idTipoIdentificacion}
                onChange={handleChange}
                disabled={cargando}
                required
              >
                {tiposId.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="numeroIdentificacion">Número de identificación *</label>
              <input
                id="numeroIdentificacion"
                name="numeroIdentificacion"
                type="text"
                placeholder="Ej. C4F7X92K1"
                value={form.numeroIdentificacion}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <h3>4. Contacto de emergencia</h3>
          <div style={{ ...gridStyle, marginBottom: '1.75rem' }}>
            <div>
              <label htmlFor="contactoNombre">Nombre(s) *</label>
              <input id="contactoNombre" name="contactoNombre" type="text" value={form.contactoNombre} onChange={handleChange} required />
            </div>

            <div>
              <label htmlFor="contactoApellidos">Apellidos</label>
              <input id="contactoApellidos" name="contactoApellidos" type="text" value={form.contactoApellidos} onChange={handleChange} />
            </div>

            <div>
              <label htmlFor="contactoParentesco">Parentesco *</label>
              <input
                id="contactoParentesco"
                name="contactoParentesco"
                type="text"
                placeholder="Ej. Madre, Hermano, Pareja"
                value={form.contactoParentesco}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label htmlFor="contactoTelefono">Teléfono de emergencia *</label>
              <input id="contactoTelefono" name="contactoTelefono" type="tel" value={form.contactoTelefono} onChange={handleChange} required />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <span>
              ¿Ya tienes cuenta? <Link to="/login">Inicia sesión aquí</Link>
            </span>

            <button type="submit" className="btn btn-primary" disabled={enviando || cargando}>
              {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}