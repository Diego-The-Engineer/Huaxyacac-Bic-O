import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { api } from '../api/endpoints.js';
import {
  aFechaHoraApi,
  fechaHoraCorta,
  fechaHoraInputLocal,
  money,
  resumirHorarios,
} from '../lib/format.js';

const MAX_BICICLETAS = 5; // RN-03: máximo 5 bicicletas por reserva
const PASOS = [
  { num: 1, titulo: '1. Buscar' },
  { num: 2, titulo: '2. Elegir bicicletas' },
  { num: 3, titulo: '3. Devolución' },
  { num: 4, titulo: '4. Cotización y confirmar' },
];

export default function Reservar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const auth = useAuth();
  const usuario = auth?.usuario ?? auth?.user;

  const [paso, setPaso] = useState(1);
  const [tipos, setTipos] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [disponibles, setDisponibles] = useState([]);
  const [cotizacion, setCotizacion] = useState(null);

  const [cargandoCatalogos, setCargandoCatalogos] = useState(true);
  const [buscando, setBuscando] = useState(false);
  const [cotizando, setCotizando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState('');

  const [borrador, setBorrador] = useState({
    idTipo: searchParams.get('tipo') || '',
    idSucursalRecogida: searchParams.get('sucursal') || '',
    inicio: fechaHoraInputLocal(2),
    fin: fechaHoraInputLocal(6),
    bicicletasSeleccionadas: [],
    idSucursalDevolucion: searchParams.get('sucursal') || '',
  });

  useEffect(() => {
    let activo = true;
    Promise.all([api.tipos(), api.sucursales()])
      .then(([listaTipos, listaSucursales]) => {
        if (!activo) return;
        const tiposOk = listaTipos || [];
        const sucOk = listaSucursales || [];
        setTipos(tiposOk);
        setSucursales(sucOk);

        setBorrador((prev) => {
          const idTipoDef = prev.idTipo || (tiposOk[0]?.id ? String(tiposOk[0].id) : '');
          const idSucDef = prev.idSucursalRecogida || (sucOk[0]?.id ? String(sucOk[0].id) : '');
          return {
            ...prev,
            idTipo: idTipoDef,
            idSucursalRecogida: idSucDef,
            idSucursalDevolucion: prev.idSucursalDevolucion || idSucDef,
          };
        });
      })
      .catch(() => {
        if (activo) setError('No se pudieron cargar los tipos de bicicleta y sucursales.');
      })
      .finally(() => {
        if (activo) setCargandoCatalogos(false);
      });

    return () => {
      activo = false;
    };
  }, []);

  const tipoActual = tipos.find((t) => String(t.id) === String(borrador.idTipo));
  const sucursalRecogidaActual = sucursales.find((s) => String(s.id) === String(borrador.idSucursalRecogida));
  const sucursalDevolucionActual = sucursales.find((s) => String(s.id) === String(borrador.idSucursalDevolucion));

  const actualizarCampo = (campo, valor) => {
    setError('');
    setBorrador((prev) => {
      const siguiente = { ...prev, [campo]: valor };
      if (campo === 'idSucursalRecogida' && prev.idSucursalDevolucion === prev.idSucursalRecogida) {
        siguiente.idSucursalDevolucion = valor;
      }
      return siguiente;
    });
  };

  // --- PASO 1: Buscar disponibilidad (JR-06) ---
  const handleBuscarDisponibilidad = async (e) => {
    e.preventDefault();
    setError('');

    if (!borrador.idTipo || !borrador.idSucursalRecogida || !borrador.inicio || !borrador.fin) {
      setError('Completa tipo de bicicleta, sucursal y fechas de recogida y devolución.');
      return;
    }

    const inicioDate = new Date(borrador.inicio);
    const finDate = new Date(borrador.fin);
    if (finDate <= inicioDate) {
      setError('La fecha y hora de devolución debe ser posterior a la de recogida.');
      return;
    }
    if ((finDate - inicioDate) < 3600 * 1000) {
      setError('La duración mínima de una renta es de 1 hora (RN-04).');
      return;
    }

    setBuscando(true);
    try {
      const lista = await api.disponibilidad({
        idTipo: Number(borrador.idTipo),
        idSucursal: Number(borrador.idSucursalRecogida),
        inicio: aFechaHoraApi(borrador.inicio),
        fin: aFechaHoraApi(borrador.fin),
      });

      setDisponibles(lista || []);
      setCotizacion(null);
      setBorrador((prev) => ({ ...prev, bicicletasSeleccionadas: [] }));
      setPaso(2);
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo consultar la disponibilidad.');
    } finally {
      setBuscando(false);
    }
  };

  // --- PASO 2: Elegir de 1 a 5 bicicletas (RN-03) ---
  const toggleBicicleta = (bici) => {
    setError('');
    setBorrador((prev) => {
      const yaEsta = prev.bicicletasSeleccionadas.some((b) => b.id === bici.id);
      if (yaEsta) {
        return {
          ...prev,
          bicicletasSeleccionadas: prev.bicicletasSeleccionadas.filter((b) => b.id !== bici.id),
        };
      }
      if (prev.bicicletasSeleccionadas.length >= MAX_BICICLETAS) {
        return prev;
      }
      return {
        ...prev,
        bicicletasSeleccionadas: [...prev.bicicletasSeleccionadas, bici],
      };
    });
  };

  // --- PASO 3 -> PASO 4: Cotizar ---
  const handleIrACotizacion = async () => {
    setError('');
    if (!borrador.idSucursalDevolucion) {
      setError('Selecciona una sucursal de devolución.');
      return;
    }

    setCotizando(true);
    try {
      const resp = await api.cotizar({
        idTipo: Number(borrador.idTipo),
        inicio: aFechaHoraApi(borrador.inicio),
        fin: aFechaHoraApi(borrador.fin),
        cantidad: borrador.bicicletasSeleccionadas.length,
      });
      setCotizacion(resp);
      setPaso(4);
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo calcular la cotización para ese horario.');
    } finally {
      setCotizando(false);
    }
  };

  // --- PASO 4: Confirmar reserva (JR-08 -> /pago/:folio) ---
  const handleConfirmarReserva = async () => {
    setError('');
    if (!usuario) {
      setError('Inicia sesión con tu cuenta de cliente para confirmar la reserva.');
      return;
    }

    setConfirmando(true);
    try {
      const payload = {
        idSucursalRecogida: Number(borrador.idSucursalRecogida),
        idSucursalDevolucion: Number(borrador.idSucursalDevolucion),
        inicio: aFechaHoraApi(borrador.inicio),
        fin: aFechaHoraApi(borrador.fin),
        bicicletas: borrador.bicicletasSeleccionadas.map((b) => b.id),
      };

      const res = await api.crearReserva(payload);
      navigate(`/pago/${res.folio}`);
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo crear la reserva. Verifica la disponibilidad.');
    } finally {
      setConfirmando(false);
    }
  };

  const limiteAlcanzado = borrador.bicicletasSeleccionadas.length >= MAX_BICICLETAS;

  return (
    <>
      <PageHeader titulo="Reservar bicicleta" subtitulo="Elige fechas, bicicletas y sucursales." />

      <div className="container" style={{ maxWidth: '960px', margin: '0 auto 3rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.5rem',
            marginBottom: '1.5rem',
          }}
        >
          {PASOS.map((p) => {
            const activo = paso === p.num;
            const completado = paso > p.num;
            return (
              <button
                key={p.num}
                type="button"
                disabled={p.num > paso}
                onClick={() => {
                  setError('');
                  setPaso(p.num);
                }}
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  border: activo ? '2px solid #6e1922' : '1px solid #d6c7b2',
                  backgroundColor: activo ? '#6e1922' : completado ? '#f5ebe0' : '#fffdf9',
                  color: activo ? '#ffffff' : '#3d1c1e',
                  fontWeight: activo || completado ? 700 : 500,
                  cursor: p.num <= paso ? 'pointer' : 'not-allowed',
                  textAlign: 'left',
                }}
              >
                {completado ? `✓ ${p.titulo}` : p.titulo}
              </button>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="alert-error"
            style={{
              backgroundColor: '#fdecea',
              color: '#6e1922',
              border: '1px solid #6e1922',
              padding: '0.9rem 1.1rem',
              borderRadius: '8px',
              marginBottom: '1.25rem',
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        {/* ================= PASO 1: BUSCAR DISPONIBILIDAD ================= */}
        {paso === 1 && (
          <form onSubmit={handleBuscarDisponibilidad} className="card">
            <h3>Paso 1 · ¿Qué bicicleta necesitas y cuándo?</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <label htmlFor="idTipo">Tipo de bicicleta *</label>
                <select
                  id="idTipo"
                  value={borrador.idTipo}
                  onChange={(e) => actualizarCampo('idTipo', e.target.value)}
                  disabled={cargandoCatalogos}
                  required
                >
                  {tipos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nombre} ({money(t.precioHora)}/h · {money(t.precioDia)}/día)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="idSucursalRecogida">Sucursal de recogida *</label>
                <select
                  id="idSucursalRecogida"
                  value={borrador.idSucursalRecogida}
                  onChange={(e) => actualizarCampo('idSucursalRecogida', e.target.value)}
                  disabled={cargandoCatalogos}
                  required
                >
                  {sucursales.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} ({s.region})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="inicio">Recogida (fecha y hora) *</label>
                <input
                  id="inicio"
                  type="datetime-local"
                  value={borrador.inicio}
                  onChange={(e) => actualizarCampo('inicio', e.target.value)}
                  required
                />
              </div>

              <div>
                <label htmlFor="fin">Devolución (fecha y hora) *</label>
                <input
                  id="fin"
                  type="datetime-local"
                  value={borrador.fin}
                  onChange={(e) => actualizarCampo('fin', e.target.value)}
                  required
                />
              </div>
            </div>

            {tipoActual && (
              <div
                className="alert-info"
                style={{
                  backgroundColor: '#f8f1e7',
                  border: '1px solid #d99b26',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.25rem',
                  fontSize: '0.95rem',
                }}
              >
                <strong>{tipoActual.nombre}:</strong> {tipoActual.descripcion} ·{' '}
                <span>Depósito: <strong>{money(tipoActual.depositoGarantia)}</strong></span>
                {tipoActual.edadRecomendada != null && (
                  <> · <span>Edad mín.: <strong>{tipoActual.edadRecomendada} años</strong></span></>
                )}
                {tipoActual.estaturaRecomendadaCm != null && (
                  <> · <span>Estatura mín.: <strong>{tipoActual.estaturaRecomendadaCm} cm</strong></span></>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary" disabled={cargandoCatalogos || buscando}>
                {buscando ? 'Consultando disponibilidad...' : 'Buscar bicicletas disponibles'}
              </button>
            </div>
          </form>
        )}

        {/* ================= PASO 2: ELEGIR BICICLETAS ================= */}
        {paso === 2 && (
          <div className="card">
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
                <h3 style={{ margin: 0 }}>Paso 2 · Elige tus bicicletas</h3>
                <p style={{ margin: '0.25rem 0 0', opacity: 0.85 }}>
                  {tipoActual?.nombre} en <strong>{sucursalRecogidaActual?.nombre}</strong> ·{' '}
                  {fechaHoraCorta(borrador.inicio)} a {fechaHoraCorta(borrador.fin)}
                </p>
              </div>

              <span
                className="badge"
                style={{
                  backgroundColor: limiteAlcanzado ? '#6e1922' : '#1f5c54',
                  color: '#fff',
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  fontWeight: 600,
                }}
              >
                Seleccionadas: {borrador.bicicletasSeleccionadas.length} / {MAX_BICICLETAS}
              </span>
            </div>

            {limiteAlcanzado && (
              <div
                className="alert-info"
                style={{
                  backgroundColor: '#fff6e5',
                  border: '1px solid #d99b26',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                }}
              >
                Has alcanzado el máximo permitido de <strong>{MAX_BICICLETAS} bicicletas por reserva (RN-03)</strong>.
              </div>
            )}

            {disponibles.length === 0 ? (
              <div style={{ padding: '1.5rem 0', textAlign: 'center' }}>
                <p>No hay bicicletas disponibles de este tipo en la sucursal y horario seleccionados.</p>
                <button type="button" className="btn" onClick={() => setPaso(1)}>
                  ← Cambiar horario o sucursal
                </button>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  {disponibles.map((bici) => {
                    const seleccionada = borrador.bicicletasSeleccionadas.some((b) => b.id === bici.id);
                    const bloquearAgregar = !seleccionada && limiteAlcanzado;

                    return (
                      <div
                        key={bici.id}
                        style={{
                          border: seleccionada ? '2px solid #1f5c54' : '1px solid #d6c7b2',
                          backgroundColor: seleccionada ? '#eef7f5' : '#ffffff',
                          borderRadius: '10px',
                          padding: '1rem',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                        }}
                      >
                        <div>
                          {bici.foto && (
                            <img
                              src={bici.foto}
                              alt={`${bici.marca} ${bici.modelo}`}
                              style={{
                                width: '100%',
                                height: '140px',
                                objectFit: 'cover',
                                borderRadius: '6px',
                                marginBottom: '0.6rem',
                              }}
                            />
                          )}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong style={{ color: '#6e1922' }}>{bici.codigo}</strong>
                            {seleccionada && (
                              <span style={{ color: '#1f5c54', fontWeight: 700, fontSize: '0.85rem' }}>
                                ✓ Elegida
                              </span>
                            )}
                          </div>
                          <div style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                            {bici.marca} {bici.modelo}
                          </div>
                          <div style={{ fontSize: '0.9rem', opacity: 0.85, marginTop: '0.35rem' }}>
                            Rodada {bici.rodada || '—'} · Talla {bici.talla || '—'} · Color {bici.color || '—'}
                          </div>
                        </div>

                        <button
                          type="button"
                          className={seleccionada ? 'btn' : 'btn btn-primary'}
                          disabled={bloquearAgregar}
                          onClick={() => toggleBicicleta(bici)}
                          style={{ width: '100%' }}
                        >
                          {seleccionada
                            ? 'Quitar de la reserva'
                            : bloquearAgregar
                            ? 'Máximo 5 alcanzado'
                            : 'Seleccionar bicicleta'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn" onClick={() => setPaso(1)}>
                    ← Cambiar búsqueda
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={borrador.bicicletasSeleccionadas.length === 0}
                    onClick={() => {
                      setError('');
                      setPaso(3);
                    }}
                  >
                    Continuar a devolución ({borrador.bicicletasSeleccionadas.length}) →
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ================= PASO 3: SUCURSAL DE DEVOLUCIÓN ================= */}
        {paso === 3 && (
          <div className="card">
            <h3>Paso 3 · Elige la sucursal de devolución</h3>
            <p style={{ opacity: 0.85 }}>
              Puedes entregar las bicicletas en la misma sucursal donde las recoges o en otra sucursal de Oaxaca.
            </p>

            <div style={{ maxWidth: '480px', marginBottom: '1.25rem' }}>
              <label htmlFor="idSucursalDevolucion">Sucursal de devolución *</label>
              <select
                id="idSucursalDevolucion"
                value={borrador.idSucursalDevolucion}
                onChange={(e) => actualizarCampo('idSucursalDevolucion', e.target.value)}
              >
                {sucursales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} ({s.region})
                    {String(s.id) === String(borrador.idSucursalRecogida) ? ' — Misma de recogida' : ''}
                  </option>
                ))}
              </select>
            </div>

            {sucursalDevolucionActual && (
              <div
                style={{
                  backgroundColor: '#f8f1e7',
                  border: '1px solid #d6c7b2',
                  borderRadius: '8px',
                  padding: '0.9rem 1rem',
                  marginBottom: '1.5rem',
                }}
              >
                <strong>{sucursalDevolucionActual.nombre}</strong>
                {sucursalDevolucionActual.direccion && (
                  <div style={{ marginTop: '0.25rem' }}>{sucursalDevolucionActual.direccion}</div>
                )}
                {Array.isArray(sucursalDevolucionActual.horarios) && sucursalDevolucionActual.horarios.length > 0 && (
                  <div style={{ marginTop: '0.4rem', fontSize: '0.9rem' }}>
                    Horarios:{' '}
                    {resumirHorarios(sucursalDevolucionActual.horarios)
                      .map((h) => `${h.etiqueta} ${h.horas}`)
                      .join(' · ')}
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => setPaso(2)}>
                ← Volver a bicicletas
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={cotizando}
                onClick={handleIrACotizacion}
              >
                {cotizando ? 'Calculando tarifa...' : 'Ver cotización →'}
              </button>
            </div>
          </div>
        )}

        {/* ================= PASO 4: COTIZACIÓN Y CONFIRMACIÓN ================= */}
        {paso === 4 && cotizacion && (
          <div className="card">
            <h3>Paso 4 · Resumen y cotización</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.25rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ backgroundColor: '#faf6f0', padding: '1rem', borderRadius: '8px', border: '1px solid #e2d6c5' }}>
                <h4 style={{ marginTop: 0 }}>Detalle de la renta</h4>
                <p><strong>Tipo:</strong> {cotizacion.tipo}</p>
                <p><strong>Duración:</strong> {(cotizacion.minutos / 60).toFixed(1)} h</p>
                <p><strong>Recogida:</strong> {sucursalRecogidaActual?.nombre} ({fechaHoraCorta(borrador.inicio)})</p>
                <p><strong>Devolución:</strong> {sucursalDevolucionActual?.nombre} ({fechaHoraCorta(borrador.fin)})</p>
                <p style={{ marginBottom: '0.4rem' }}>
                  <strong>Bicicletas ({borrador.bicicletasSeleccionadas.length}):</strong>
                </p>
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {borrador.bicicletasSeleccionadas.map((b) => (
                    <li key={b.id}>
                      <strong>{b.codigo}</strong> — {b.marca} {b.modelo}
                    </li>
                  ))}
                </ul>
              </div>

              <div style={{ backgroundColor: '#faf6f0', padding: '1rem', borderRadius: '8px', border: '1px solid #e2d6c5' }}>
                <h4 style={{ marginTop: 0 }}>Desglose económico</h4>
                <p>
                  <strong>Tarifa base:</strong> {money(cotizacion.precioHoraBase)}/h · {money(cotizacion.precioDiaBase)}/día
                </p>
                <p>
                  <strong>Temporada:</strong>{' '}
                  {cotizacion.temporada
                    ? `${cotizacion.temporada} (+${cotizacion.porcentajeTemporada}%)`
                    : 'Regular (sin recargo)'}
                </p>
                <p>
                  <strong>Subtotal por bicicleta:</strong> {money(cotizacion.subtotalPorBicicleta)}
                </p>
                <p style={{ fontSize: '1.1rem', color: '#6e1922' }}>
                  <strong>Total de renta ({cotizacion.cantidad}):</strong> {money(cotizacion.total)}
                </p>
                <hr style={{ border: 'none', borderTop: '1px solid #d6c7b2', margin: '0.75rem 0' }} />
                <p style={{ color: '#1f5c54', fontWeight: 700 }}>
                  Anticipo requerido (30 %): {money(cotizacion.anticipo)}
                </p>
                <p style={{ marginBottom: 0 }}>
                  <strong>Depósito en garantía total:</strong> {money(cotizacion.depositoTotal)}{' '}
                  <span style={{ fontSize: '0.88rem', opacity: 0.8 }}>
                    ({money(cotizacion.depositoPorBicicleta)} c/u)
                  </span>
                </p>
              </div>
            </div>

            {!usuario && (
              <div
                className="alert-info"
                style={{
                  backgroundColor: '#fff6e5',
                  border: '1px solid #d99b26',
                  borderRadius: '8px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.25rem',
                }}
              >
                Para confirmar tu reserva necesitas una cuenta activa.{' '}
                <Link to="/login">Inicia sesión</Link> o <Link to="/registro">regístrate aquí</Link>.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => setPaso(3)} disabled={confirmando}>
                ← Cambiar sucursal de devolución
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={confirmando || !usuario}
                onClick={handleConfirmarReserva}
              >
                {confirmando ? 'Confirmando reserva...' : 'Confirmar reserva y pasar a pago →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}