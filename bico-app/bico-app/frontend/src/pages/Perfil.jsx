import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/endpoints.js';

export default function Perfil() {
  const [perfil, setPerfil] = useState(null);
  const [paises, setPaises] = useState([]);
  const [tiposId, setTiposId] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [guardandoPerfil, setGuardandoPerfil] = useState(false);
  const [msgPerfil, setMsgPerfil] = useState({ tipo: '', texto: '' });

  const [guardandoPass, setGuardandoPass] = useState(false);
  const [msgPass, setMsgPass] = useState({ tipo: '', texto: '' });

  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    telefono: '',
    fechaNacimiento: '',
    idPais: '',
    contactoNombre: '',
    contactoApellidos: '',
    contactoParentesco: '',
    contactoTelefono: '',
    contactoCorreo: '',
    idIdentificacion: '',
    idTipoIdentificacion: '',
    numeroIdentificacion: '',
  });

  const [passForm, setPassForm] = useState({
    passwordActual: '',
    passwordNueva: '',
    confirmarPassword: '',
  });

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const data = await api.perfil();
      setPerfil(data);

      const primeraId = data.identificaciones?.[0];
      setForm({
        nombres: data.nombres || '',
        apellidos: data.apellidos || '',
        telefono: data.telefono || '',
        fechaNacimiento: data.fechaNacimiento || '',
        idPais: data.idPais ? String(data.idPais) : '',
        contactoNombre: data.contactoEmergencia?.nombre || '',
        contactoApellidos: data.contactoEmergencia?.apellidos || '',
        contactoParentesco: data.contactoEmergencia?.parentesco || '',
        contactoTelefono: data.contactoEmergencia?.telefono || '',
        contactoCorreo: data.contactoEmergencia?.correo || '',
        idIdentificacion: primeraId?.idIdentificacion ? String(primeraId.idIdentificacion) : '',
        idTipoIdentificacion: primeraId?.idTipoIdentificacion ? String(primeraId.idTipoIdentificacion) : '',
        numeroIdentificacion: primeraId?.numero || '',
      });

      if (data.rol === 'CLIENTE') {
        const [listaPaises, listaTipos] = await Promise.all([api.paises(), api.identificaciones()]);
        setPaises(listaPaises || []);
        setTiposId(listaTipos || []);
        if (!primeraId && listaTipos?.[0]?.id) {
          setForm((prev) => ({ ...prev, idTipoIdentificacion: String(listaTipos[0].id) }));
        }
      }
    } catch (err) {
      setMsgPerfil({ tipo: 'error', texto: err?.message || 'No se pudo cargar la información del perfil.' });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (msgPerfil.texto) setMsgPerfil({ tipo: '', texto: '' });
  };

  const handleGuardarPerfil = async (e) => {
    e.preventDefault();
    setMsgPerfil({ tipo: '', texto: '' });

    if (!form.nombres.trim() || !form.apellidos.trim() || !form.telefono.trim()) {
      setMsgPerfil({ tipo: 'error', texto: 'Nombre, apellidos y teléfono son obligatorios.' });
      return;
    }

    if (perfil?.rol === 'CLIENTE') {
      if (!form.contactoNombre.trim() || !form.contactoParentesco.trim() || !form.contactoTelefono.trim()) {
        setMsgPerfil({ tipo: 'error', texto: 'Completa los datos obligatorios del contacto de emergencia.' });
        return;
      }
    }

    setGuardandoPerfil(true);
    try {
      const payload = {
        nombres: form.nombres.trim(),
        apellidos: form.apellidos.trim(),
        telefono: form.telefono.trim(),
        fechaNacimiento: perfil?.rol === 'CLIENTE' && form.fechaNacimiento ? form.fechaNacimiento : null,
        idPais: perfil?.rol === 'CLIENTE' && form.idPais ? Number(form.idPais) : null,
        contactoEmergencia:
          perfil?.rol === 'CLIENTE'
            ? {
                nombre: form.contactoNombre.trim(),
                apellidos: form.contactoApellidos.trim() || null,
                parentesco: form.contactoParentesco.trim(),
                telefono: form.contactoTelefono.trim(),
                correo: form.contactoCorreo.trim() || null,
              }
            : null,
        identificacion:
          perfil?.rol === 'CLIENTE' && form.numeroIdentificacion.trim()
            ? {
                idIdentificacion: form.idIdentificacion ? Number(form.idIdentificacion) : null,
                idTipoIdentificacion: Number(form.idTipoIdentificacion),
                numero: form.numeroIdentificacion.trim().toUpperCase(),
              }
            : null,
      };

      const actualizado = await api.actualizarPerfil(payload);
      setPerfil(actualizado);
      setMsgPerfil({ tipo: 'ok', texto: 'Datos de perfil actualizados correctamente.' });
    } catch (err) {
      setMsgPerfil({ tipo: 'error', texto: err?.message || 'No se pudieron guardar los cambios.' });
    } finally {
      setGuardandoPerfil(false);
    }
  };

  const handleCambiarPassword = async (e) => {
    e.preventDefault();
    setMsgPass({ tipo: '', texto: '' });

    if (!passForm.passwordActual) {
      setMsgPass({ tipo: 'error', texto: 'Ingresa tu contraseña actual.' });
      return;
    }
    if (passForm.passwordNueva.length < 8) {
      setMsgPass({ tipo: 'error', texto: 'La nueva contraseña debe tener al menos 8 caracteres.' });
      return;
    }
    if (passForm.passwordNueva !== passForm.confirmarPassword) {
      setMsgPass({ tipo: 'error', texto: 'La confirmación no coincide con la nueva contraseña.' });
      return;
    }

    setGuardandoPass(true);
    try {
      const resp = await api.cambiarPassword({
        passwordActual: passForm.passwordActual,
        passwordNueva: passForm.passwordNueva,
      });
      setPassForm({ passwordActual: '', passwordNueva: '', confirmarPassword: '' });
      setMsgPass({ tipo: 'ok', texto: resp?.message || 'Contraseña actualizada correctamente.' });
    } catch (err) {
      setMsgPass({ tipo: 'error', texto: err?.message || 'No se pudo actualizar la contraseña.' });
    } finally {
      setGuardandoPass(false);
    }
  };

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '1rem',
    marginBottom: '1.25rem',
  };

  return (
    <>
      <PageHeader
        titulo="Mi perfil"
        subtitulo="Datos de tu cuenta, contacto de emergencia y contraseña."
      />

      <div className="container" style={{ maxWidth: '880px', margin: '0 auto 3rem' }}>
        {cargando ? (
          <div className="card">Cargando información de tu cuenta...</div>
        ) : perfil ? (
          <>
            {/* ================= TARJETA 1: DATOS DE PERFIL ================= */}
            <form onSubmit={handleGuardarPerfil} className="card" style={{ marginBottom: '1.75rem' }} noValidate>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <h3 style={{ margin: 0 }}>Información personal</h3>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', opacity: 0.85 }}>
                    Correo de acceso: <strong>{perfil.correo}</strong>
                  </p>
                </div>

                <span
                  className="badge"
                  style={{
                    backgroundColor: '#1f5c54',
                    color: '#fff',
                    padding: '0.35rem 0.8rem',
                    borderRadius: '999px',
                    fontWeight: 600,
                  }}
                >
                  ROL: {perfil.rol}
                </span>
              </div>

              {perfil.empleado && (
                <div
                  style={{
                    backgroundColor: '#f8f1e7',
                    border: '1px solid #d99b26',
                    borderRadius: '8px',
                    padding: '0.75rem 1rem',
                    marginBottom: '1.25rem',
                    fontSize: '0.95rem',
                  }}
                >
                  <strong>Sucursal asignada:</strong> {perfil.empleado.sucursal}
                </div>
              )}

              {msgPerfil.texto && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: msgPerfil.tipo === 'ok' ? '#eef7f5' : '#fdecea',
                    color: msgPerfil.tipo === 'ok' ? '#1f5c54' : '#6e1922',
                    border: `1px solid ${msgPerfil.tipo === 'ok' ? '#1f5c54' : '#6e1922'}`,
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    fontWeight: 500,
                  }}
                >
                  {msgPerfil.texto}
                </div>
              )}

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
                  <label htmlFor="telefono">Teléfono *</label>
                  <input id="telefono" name="telefono" type="tel" value={form.telefono} onChange={handleChange} required />
                </div>

                {perfil.rol === 'CLIENTE' && (
                  <>
                    <div>
                      <label htmlFor="fechaNacimiento">Fecha de nacimiento *</label>
                      <input
                        id="fechaNacimiento"
                        name="fechaNacimiento"
                        type="date"
                        value={form.fechaNacimiento}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="idPais">País de origen *</label>
                      <select id="idPais" name="idPais" value={form.idPais} onChange={handleChange}>
                        {paises.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>

              {perfil.rol === 'CLIENTE' && (
                <>
                  <hr style={{ border: 'none', borderTop: '1px solid #e2d6c5', margin: '1.25rem 0' }} />
                  <h4>Identificación oficial</h4>
                  <div style={gridStyle}>
                    <div>
                      <label htmlFor="idTipoIdentificacion">Tipo de identificación</label>
                      <select
                        id="idTipoIdentificacion"
                        name="idTipoIdentificacion"
                        value={form.idTipoIdentificacion}
                        onChange={handleChange}
                      >
                        {tiposId.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="numeroIdentificacion">Número de identificación</label>
                      <input
                        id="numeroIdentificacion"
                        name="numeroIdentificacion"
                        type="text"
                        value={form.numeroIdentificacion}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <hr style={{ border: 'none', borderTop: '1px solid #e2d6c5', margin: '1.25rem 0' }} />
                  <h4>Contacto de emergencia</h4>
                  <div style={gridStyle}>
                    <div>
                      <label htmlFor="contactoNombre">Nombre(s) *</label>
                      <input
                        id="contactoNombre"
                        name="contactoNombre"
                        type="text"
                        value={form.contactoNombre}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="contactoApellidos">Apellidos</label>
                      <input
                        id="contactoApellidos"
                        name="contactoApellidos"
                        type="text"
                        value={form.contactoApellidos}
                        onChange={handleChange}
                      />
                    </div>

                    <div>
                      <label htmlFor="contactoParentesco">Parentesco *</label>
                      <input
                        id="contactoParentesco"
                        name="contactoParentesco"
                        type="text"
                        value={form.contactoParentesco}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="contactoTelefono">Teléfono de emergencia *</label>
                      <input
                        id="contactoTelefono"
                        name="contactoTelefono"
                        type="tel"
                        value={form.contactoTelefono}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="contactoCorreo">Correo electrónico</label>
                      <input
                        id="contactoCorreo"
                        name="contactoCorreo"
                        type="email"
                        value={form.contactoCorreo}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={guardandoPerfil}>
                  {guardandoPerfil ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>

            {/* ================= TARJETA 2: CAMBIO DE CONTRASEÑA ================= */}
            <form onSubmit={handleCambiarPassword} className="card" noValidate>
              <h3 style={{ marginTop: 0 }}>Cambiar contraseña</h3>
              <p style={{ fontSize: '0.9rem', opacity: 0.85, marginTop: '-0.4rem' }}>
                Usa al menos 8 caracteres. Tu sesión actual seguirá activa tras el cambio.
              </p>

              {msgPass.texto && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: msgPass.tipo === 'ok' ? '#eef7f5' : '#fdecea',
                    color: msgPass.tipo === 'ok' ? '#1f5c54' : '#6e1922',
                    border: `1px solid ${msgPass.tipo === 'ok' ? '#1f5c54' : '#6e1922'}`,
                    padding: '0.85rem 1rem',
                    borderRadius: '8px',
                    marginBottom: '1.25rem',
                    fontWeight: 500,
                  }}
                >
                  {msgPass.texto}
                </div>
              )}

              <div style={gridStyle}>
                <div>
                  <label htmlFor="passwordActual">Contraseña actual *</label>
                  <input
                    id="passwordActual"
                    type="password"
                    value={passForm.passwordActual}
                    onChange={(e) => setPassForm((p) => ({ ...p, passwordActual: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="passwordNueva">Nueva contraseña (mín. 8 caracteres) *</label>
                  <input
                    id="passwordNueva"
                    type="password"
                    value={passForm.passwordNueva}
                    onChange={(e) => setPassForm((p) => ({ ...p, passwordNueva: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="confirmarPassword">Confirmar nueva contraseña *</label>
                  <input
                    id="confirmarPassword"
                    type="password"
                    value={passForm.confirmarPassword}
                    onChange={(e) => setPassForm((p) => ({ ...p, confirmarPassword: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={guardandoPass}>
                  {guardandoPass ? 'Actualizando...' : 'Actualizar contraseña'}
                </button>
              </div>
            </form>
          </>
        ) : null}
      </div>
    </>
  );
}