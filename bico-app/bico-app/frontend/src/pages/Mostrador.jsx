import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import { api } from '../api/endpoints.js';
import { fechaHoraCorta, money } from '../lib/format.js';

function toLocalInputValue(isoStr) {
  if (!isoStr) return '';
  return isoStr.slice(0, 16);
}

function sumarMinutosIso(isoStr, mins) {
  const base = isoStr ? new Date(isoStr) : new Date();
  const d = new Date(base.getTime() + mins * 60000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function Mostrador() {
  const qc = useQueryClient();
  const hoyIso = new Date().toISOString().slice(0, 10);

  const [idSucursal, setIdSucursal] = useState('');
  const [fecha, setFecha] = useState(hoyIso);
  const [folioBuscado, setFolioBuscado] = useState('');
  const [folioActivo, setFolioActivo] = useState('');
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  // Estado JR-13 (Entrega)
  const [identidadVerificada, setIdentidadVerificada] = useState(false);
  const [checklistState, setChecklistState] = useState({});
  const [obsRevision, setObsRevision] = useState({});
  const [reemplazoSel, setReemplazoSel] = useState({});
  const [opcionesReemplazo, setOpcionesReemplazo] = useState({});
  const [metodoSaldo, setMetodoSaldo] = useState('TARJETA');
  const [ultimos4Saldo, setUltimos4Saldo] = useState('');
  const [metodoDeposito, setMetodoDeposito] = useState('TARJETA');
  const [ultimos4Deposito, setUltimos4Deposito] = useState('');

  // Estado JR-14 (Devolución)
  const [sucursalDevReal, setSucursalDevReal] = useState('');
  const [metodoLiquidacion, setMetodoLiquidacion] = useState('EFECTIVO');
  const [devolucionReal, setDevolucionReal] = useState('');
  const [danoForm, setDanoForm] = useState({
    idDetalleReserva: '',
    idDetalleRevision: '',
    descripcion: '',
    monto: '',
  });
  const [liquidacionFinal, setLiquidacionFinal] = useState(null);

  const sucursalesQuery = useQuery({ queryKey: ['sucursales'], queryFn: api.sucursales });
  const perfilQuery = useQuery({ queryKey: ['perfil-mostrador'], queryFn: api.perfil });

  // Seleccionar por defecto la sucursal asignada al empleado (o la primera disponible)
  useEffect(() => {
    if (idSucursal) return;
    const sucs = sucursalesQuery.data || [];
    const sucEmp = perfilQuery.data?.empleado?.sucursal;
    if (sucEmp && sucs.length > 0) {
      const encontrada = sucs.find((s) => s.nombre === sucEmp);
      if (encontrada) {
        setIdSucursal(String(encontrada.id ?? encontrada.idSucursal));
        return;
      }
    }
    if (sucs.length > 0) {
      setIdSucursal(String(sucs[0].id ?? sucs[0].idSucursal));
    }
  }, [sucursalesQuery.data, perfilQuery.data, idSucursal]);

  const agendaQuery = useQuery({
    queryKey: ['mostrador-agenda', idSucursal, fecha],
    queryFn: () => api.mostradorAgenda({ idSucursal, fecha }),
    enabled: Boolean(idSucursal),
  });

  const detalleQuery = useQuery({
    queryKey: ['mostrador-reserva', folioActivo],
    queryFn: () => api.mostradorDetalleReserva(folioActivo),
    enabled: Boolean(folioActivo),
  });

  const reserva = detalleQuery.data;

  // Inicializar formularios al cargar una reserva
  useEffect(() => {
    if (!reserva) return;
    setIdentidadVerificada(false);
    setSucursalDevReal(String(reserva.idSucursalDevolucion || idSucursal || ''));
    setDevolucionReal(toLocalInputValue(reserva.finProgramado));

    const initChecks = {};
    (reserva.bicicletas || []).forEach((b) => {
      initChecks[b.idBicicleta] = {};
      (b.puntosInspeccion || []).forEach((p) => {
        initChecks[b.idBicicleta][p.idPuntoInspeccion] = { resultado: 'CORRECTO', comentario: '' };
      });
    });
    setChecklistState(initChecks);

    if (reserva.bicicletas?.[0]) {
      setDanoForm((prev) => ({
        ...prev,
        idDetalleReserva: String(reserva.bicicletas[0].idDetalleReserva),
      }));
    }
  }, [reserva?.folio]);

  const refrescarTodo = () => {
    qc.invalidateQueries({ queryKey: ['mostrador-agenda'] });
    if (folioActivo) qc.invalidateQueries({ queryKey: ['mostrador-reserva', folioActivo] });
  };

  const revisionMut = useMutation({
    mutationFn: (body) => api.mostradorRegistrarRevision(folioActivo, body),
    onSuccess: (data, vars) => {
      const huboFalla = vars.puntos.some((p) => p.resultado === 'FALLA');
      setAlerta({
        tipo: huboFalla ? 'error' : 'ok',
        texto: huboFalla
          ? 'Se registró una FALLA en la inspección: por regla RN-14, la bicicleta pasó a taller y debe reemplazarse antes de entregar.'
          : `Checklist de ${vars.tipoRevision.toLowerCase()} guardado correctamente.`,
      });
      refrescarTodo();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'Error al guardar el checklist.' }),
  });

  const reemplazarMut = useMutation({
    mutationFn: (body) => api.mostradorReemplazarBici(folioActivo, body),
    onSuccess: () => {
      setAlerta({ tipo: 'ok', texto: 'Bicicleta reemplazada por una unidad disponible del mismo tipo.' });
      refrescarTodo();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo reemplazar la bicicleta.' }),
  });

  const entregaMut = useMutation({
    mutationFn: (body) => api.mostradorEntrega(folioActivo, body),
    onSuccess: () => {
      setAlerta({ tipo: 'ok', texto: '¡Entrega completada! Saldo y depósito cobrados; bicicletas en renta.' });
      refrescarTodo();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo registrar la entrega.' }),
  });

  const cargoDanoMut = useMutation({
    mutationFn: (body) => api.mostradorCargoDano(folioActivo, body),
    onSuccess: () => {
      setAlerta({ tipo: 'ok', texto: 'Cargo por daño registrado en la reserva.' });
      setDanoForm((prev) => ({ ...prev, descripcion: '', monto: '', idDetalleRevision: '' }));
      refrescarTodo();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo registrar el cargo por daño.' }),
  });

  const devolucionMut = useMutation({
    mutationFn: (body) => api.mostradorDevolucion(folioActivo, body),
    onSuccess: (res) => {
      setLiquidacionFinal(res);
      setAlerta({ tipo: 'ok', texto: 'Devolución cerrada y liquidación de depósito calculada.' });
      refrescarTodo();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo cerrar la devolución.' }),
  });

  const cargarReemplazosParaBici = async (bici) => {
    try {
      const lista = await api.mostradorReemplazos(folioActivo, bici.idTipoBicicleta);
      setOpcionesReemplazo((prev) => ({ ...prev, [bici.idBicicleta]: lista || [] }));
    } catch (e) {
      setAlerta({ tipo: 'error', texto: e?.message || 'No se pudieron consultar reemplazos disponibles.' });
    }
  };

  const abrirReserva = (folio) => {
    setAlerta({ tipo: '', texto: '' });
    setLiquidacionFinal(null);
    setFolioActivo(folio.trim().toUpperCase());
  };

  const sucursales = sucursalesQuery.data || [];

  // Validaciones previas a entregar (JR-13)
  const todasBicisAptas = (reserva?.bicicletas || []).every((b) => b.permiteRenta);
  const todasBicisConChecklistEntrega = (reserva?.bicicletas || []).every((b) =>
    (reserva?.revisiones || []).some(
      (rev) =>
        rev.idBicicleta === b.idBicicleta &&
        rev.tipoRevision === 'ENTREGA' &&
        rev.resultadoGeneral !== 'CON_FALLAS'
    )
  );

  // Detalles de revisión de devolución disponibles para vincular cargos por daño (JR-14)
  const detallesRevDevolucion = (reserva?.revisiones || [])
    .filter((rev) => rev.tipoRevision === 'DEVOLUCION')
    .flatMap((rev) =>
      (rev.detalles || []).map((d) => ({
        ...d,
        codigoInterno: rev.codigoInterno,
      }))
    );

  return (
    <>
      <style>{`
        .mostrador-panel label {
          display: block;
          margin-bottom: 0.35rem;
          font-weight: 600;
          font-size: 0.88rem;
        }
        .mostrador-panel input:not([type="checkbox"]),
        .mostrador-panel select {
          display: block;
          width: 100%;
          box-sizing: border-box;
        }
        .mostrador-panel .table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }
        .mostrador-panel .table th {
          text-align: left;
          padding: 0.85rem 1rem;
          background-color: #faf6f0;
          border-bottom: 2px solid #d6c7b2;
          white-space: nowrap;
        }
        .mostrador-panel .table td {
          padding: 0.9rem 1rem;
          border-bottom: 1px solid #eadfce;
          vertical-align: middle;
        }
      `}</style>

      <PageHeader
        titulo="Operación en mostrador"
        subtitulo="Agenda diaria por sucursal, inspección técnica, entrega y liquidación de devoluciones."
      />

      <div className="container mostrador-panel" style={{ maxWidth: '1200px', margin: '0 auto 3rem' }}>
        {alerta.texto && (
          <div
            role="alert"
            style={{
              backgroundColor: alerta.tipo === 'ok' ? '#eef7f5' : '#fdecea',
              color: alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922',
              border: `1px solid ${alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922'}`,
              padding: '0.9rem 1.1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem',
              fontWeight: 500,
            }}
          >
            {alerta.texto}
          </div>
        )}

        <div className="card" style={{ marginBottom: '2rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.25rem',
            }}
          >
            <div>
              <h3 style={{ margin: 0 }}>Agenda del día por sucursal </h3>
              <p style={{ fontSize: '0.9rem', opacity: 0.85, margin: '0.2rem 0 0' }}>
                Reservas <strong>CONFIRMADA</strong> para entrega y <strong>EN_CURSO</strong> para recepción.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ minWidth: '200px' }}>
                <label>Sucursal</label>
                <select value={idSucursal} onChange={(e) => setIdSucursal(e.target.value)}>
                  {sucursales.map((s) => (
                    <option key={s.id ?? s.idSucursal} value={s.id ?? s.idSucursal}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ minWidth: '165px' }}>
                <label>Fecha</label>
                <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (folioBuscado.trim()) abrirReserva(folioBuscado);
                }}
                style={{ display: 'flex', gap: '0.45rem', alignItems: 'flex-end' }}
              >
                <div style={{ width: '175px' }}>
                  <label>Buscar folio directo</label>
                  <input
                    type="text"
                    placeholder="R-2026-0101"
                    value={folioBuscado}
                    onChange={(e) => setFolioBuscado(e.target.value.toUpperCase())}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Abrir
                </button>
              </form>
            </div>
          </div>

          <QueryState query={agendaQuery} emptyText="No hay entregas ni devoluciones programadas para esta sucursal y fecha.">
            {(agenda) => (
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Folio</th>
                      <th>Cliente</th>
                      <th>Horario programado</th>
                      <th>Ruta sucursales</th>
                      <th>Unidades</th>
                      <th>Estado</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(agenda || []).map((item) => (
                      <tr key={item.idReserva}>
                        <td><strong>{item.folio}</strong></td>
                        <td>
                          {item.cliente}
                          <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>{item.correoCliente}</div>
                        </td>
                        <td>
                          <div>Inicio: {fechaHoraCorta(item.inicioProgramado)}</div>
                          <div>Fin: {fechaHoraCorta(item.finProgramado)}</div>
                        </td>
                        <td>
                          {item.sucursalRecogida} → {item.sucursalDevolucion}
                        </td>
                        <td>{item.numBicicletas} bici(s)</td>
                        <td><span className="badge">{item.estado}</span></td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '0.35rem 0.8rem', fontSize: '0.88rem' }}
                            onClick={() => abrirReserva(item.folio)}
                          >
                            {item.estado === 'CONFIRMADA' ? 'Atender entrega' : 'Atender devolución'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </div>

        {folioActivo && (
          <QueryState query={detalleQuery} emptyText="No se encontró la reserva solicitada.">
            {() =>
              reserva ? (
                <div className="card" style={{ borderTop: '4px solid #6e1922' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '1rem',
                      borderBottom: '1px solid #e2d6c5',
                      paddingBottom: '1rem',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <div>
                      <span className="badge" style={{ marginBottom: '0.4rem', display: 'inline-block' }}>
                        ESTADO: {reserva.estado}
                      </span>
                      <h2 style={{ margin: 0 }}>Reserva {reserva.folio}</h2>
                      <p style={{ margin: '0.25rem 0 0', opacity: 0.85 }}>
                        {reserva.sucursalRecogida} ({fechaHoraCorta(reserva.inicioProgramado)}) →{' '}
                        {reserva.sucursalDevolucion} ({fechaHoraCorta(reserva.finProgramado)})
                      </p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div>Total renta: <strong>{money(reserva.totalEstimado)}</strong></div>
                      <div>Pagado (anticipo): <strong style={{ color: '#1f5c54' }}>{money(reserva.totalPagado)}</strong></div>
                      <div>Saldo pendiente: <strong style={{ color: '#6e1922' }}>{money(reserva.saldoPendiente)}</strong></div>
                      <div>Depósito garantía: <strong>{money(reserva.depositoTotal)}</strong></div>
                    </div>
                  </div>

                  {/* VALIDACIÓN DE IDENTIDAD DEL CLIENTE (JR-13) */}
                  <div
                    style={{
                      backgroundColor: '#faf6f0',
                      border: '1px solid #d6c7b2',
                      borderRadius: '8px',
                      padding: '1rem',
                      marginBottom: '1.5rem',
                    }}
                  >
                    <h4 style={{ marginTop: 0, marginBottom: '0.5rem' }}>
                      Titular e identificación oficial principal
                    </h4>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '0.75rem',
                      }}
                    >
                      <div>
                        <strong>Cliente:</strong> {reserva.clienteNombre}
                        <div style={{ fontSize: '0.86rem' }}>Tel. {reserva.clienteTelefono}</div>
                      </div>
                      <div>
                        <strong>Identificación registrada:</strong>{' '}
                        <span style={{ color: '#6e1922', fontWeight: 700 }}>
                          {reserva.tipoIdentificacion || 'Sin documento'} · {reserva.numeroIdentificacion || 'N/A'}
                        </span>
                      </div>
                      <div>
                        <strong>Contacto de emergencia:</strong> {reserva.contactoEmergencia || 'No registrado'}
                      </div>
                    </div>

                    {reserva.estado === 'CONFIRMADA' && (
                      <label
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.5rem',
                          marginTop: '0.85rem',
                          cursor: 'pointer',
                          color: '#1f5c54',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={identidadVerificada}
                          onChange={(e) => setIdentidadVerificada(e.target.checked)}
                        />
                        Confirmo que verifiqué físicamente la identificación oficial del titular.
                      </label>
                    )}
                  </div>

                  {/* CHECKLIST POR BICICLETA (ENTREGA O DEVOLUCIÓN) */}
                  {(reserva.estado === 'CONFIRMADA' || reserva.estado === 'EN_CURSO') && (
                    <div style={{ marginBottom: '2rem' }}>
                      <h3>
                        {reserva.estado === 'CONFIRMADA'
                          ? '1. Checklist de inspección previa a entrega (JR-13)'
                          : '1. Checklist de inspección en devolución (JR-14)'}
                      </h3>

                      {(reserva.bicicletas || []).map((b) => {
                        const tipoRev = reserva.estado === 'CONFIRMADA' ? 'ENTREGA' : 'DEVOLUCION';
                        const revGuardada = (reserva.revisiones || []).find(
                          (rev) => rev.idBicicleta === b.idBicicleta && rev.tipoRevision === tipoRev
                        );

                        return (
                          <div
                            key={b.idDetalleReserva}
                            style={{
                              border: `1px solid ${!b.permiteRenta && reserva.estado === 'CONFIRMADA' ? '#6e1922' : '#d6c7b2'}`,
                              backgroundColor: !b.permiteRenta && reserva.estado === 'CONFIRMADA' ? '#fdecea' : '#fff',
                              borderRadius: '8px',
                              padding: '1rem',
                              marginBottom: '1rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '0.5rem',
                                marginBottom: '0.75rem',
                              }}
                            >
                              <div>
                                <strong>{b.codigoInterno}</strong> · {b.tipoNombre} — {b.marca} {b.modelo} ({b.color}, {b.tallaCuadro})
                              </div>
                              <div>
                                <span className="badge">Estado bici: {b.estadoNombre}</span>{' '}
                                {revGuardada && (
                                  <span
                                    className="badge"
                                    style={{
                                      backgroundColor:
                                        revGuardada.resultadoGeneral === 'CON_FALLAS' ? '#6e1922' : '#1f5c54',
                                      color: '#fff',
                                    }}
                                  >
                                    Revisión {tipoRev}: {revGuardada.resultadoGeneral}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Si en entrega la bici cayó en mantenimiento (RN-14), ofrecer reemplazo */}
                            {reserva.estado === 'CONFIRMADA' && !b.permiteRenta && (
                              <div
                                style={{
                                  backgroundColor: '#fff',
                                  border: '1px solid #6e1922',
                                  borderRadius: '6px',
                                  padding: '0.85rem',
                                  marginBottom: '0.85rem',
                                }}
                              >
                                <strong style={{ color: '#6e1922', display: 'block', marginBottom: '0.4rem' }}>
                                  Unidad no apta para entrega ({b.estadoNombre}). Reemplázala por otra unidad {b.tipoNombre}:
                                </strong>
                                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                  <button
                                    type="button"
                                    className="btn"
                                    onClick={() => cargarReemplazosParaBici(b)}
                                  >
                                    Buscar disponibles en {reserva.sucursalRecogida}
                                  </button>

                                  {opcionesReemplazo[b.idBicicleta] && (
                                    <>
                                      <select
                                        style={{ width: '260px' }}
                                        value={reemplazoSel[b.idDetalleReserva] || ''}
                                        onChange={(e) =>
                                          setReemplazoSel({
                                            ...reemplazoSel,
                                            [b.idDetalleReserva]: e.target.value,
                                          })
                                        }
                                      >
                                        <option value="">Selecciona unidad de reemplazo...</option>
                                        {opcionesReemplazo[b.idBicicleta].map((op) => (
                                          <option key={op.idBicicleta} value={op.idBicicleta}>
                                            {op.codigoInterno} · {op.marca} {op.modelo} ({op.tallaCuadro})
                                          </option>
                                        ))}
                                      </select>
                                      <button
                                        type="button"
                                        className="btn btn-primary"
                                        disabled={!reemplazoSel[b.idDetalleReserva] || reemplazarMut.isPending}
                                        onClick={() =>
                                          reemplazarMut.mutate({
                                            idDetalleReserva: b.idDetalleReserva,
                                            idBicicletaNueva: Number(reemplazoSel[b.idDetalleReserva]),
                                          })
                                        }
                                      >
                                        Aplicar reemplazo
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Puntos de inspección */}
                            <div style={{ overflowX: 'auto' }}>
                              <table className="table">
                                <thead>
                                  <tr>
                                    <th>Punto de inspección</th>
                                    <th style={{ width: '210px' }}>Resultado</th>
                                    <th>Comentario</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {(b.puntosInspeccion || []).map((p) => {
                                    const val = checklistState[b.idBicicleta]?.[p.idPuntoInspeccion] || {
                                      resultado: 'CORRECTO',
                                      comentario: '',
                                    };
                                    return (
                                      <tr key={p.idPuntoInspeccion}>
                                        <td>
                                          <strong>{p.nombre}</strong>
                                          {p.descripcion && (
                                            <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>{p.descripcion}</div>
                                          )}
                                        </td>
                                        <td>
                                          <select
                                            value={val.resultado}
                                            onChange={(e) =>
                                              setChecklistState((prev) => ({
                                                ...prev,
                                                [b.idBicicleta]: {
                                                  ...(prev[b.idBicicleta] || {}),
                                                  [p.idPuntoInspeccion]: { ...val, resultado: e.target.value },
                                                },
                                              }))
                                            }
                                          >
                                            <option value="CORRECTO">CORRECTO</option>
                                            <option value="REQUIERE_AJUSTE">REQUIERE_AJUSTE</option>
                                            <option value="FALLA">FALLA (envía a taller)</option>
                                          </select>
                                        </td>
                                        <td>
                                          <input
                                            type="text"
                                            placeholder="Observación opcional..."
                                            value={val.comentario}
                                            onChange={(e) =>
                                              setChecklistState((prev) => ({
                                                ...prev,
                                                [b.idBicicleta]: {
                                                  ...(prev[b.idBicicleta] || {}),
                                                  [p.idPuntoInspeccion]: { ...val, comentario: e.target.value },
                                                },
                                              }))
                                            }
                                          />
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                gap: '0.75rem',
                                alignItems: 'center',
                                marginTop: '0.85rem',
                                flexWrap: 'wrap',
                              }}
                            >
                              <input
                                type="text"
                                placeholder="Observaciones generales de esta revisión..."
                                style={{ flex: 1, minWidth: '240px' }}
                                value={obsRevision[b.idBicicleta] || ''}
                                onChange={(e) =>
                                  setObsRevision({ ...obsRevision, [b.idBicicleta]: e.target.value })
                                }
                              />
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={revisionMut.isPending}
                                onClick={() => {
                                  const puntosPayload = (b.puntosInspeccion || []).map((p) => {
                                    const entry = checklistState[b.idBicicleta]?.[p.idPuntoInspeccion] || {
                                      resultado: 'CORRECTO',
                                      comentario: '',
                                    };
                                    return {
                                      idPuntoInspeccion: p.idPuntoInspeccion,
                                      resultado: entry.resultado,
                                      comentario: entry.comentario || null,
                                    };
                                  });
                                  revisionMut.mutate({
                                    idBicicleta: b.idBicicleta,
                                    tipoRevision: tipoRev,
                                    observaciones: obsRevision[b.idBicicleta] || null,
                                    puntos: puntosPayload,
                                  });
                                }}
                              >
                                Guardar checklist de {b.codigoInterno}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* ================= PASO 2 DE ENTREGA (JR-13): COBRO SALDO + DEPÓSITO ================= */}
                  {reserva.estado === 'CONFIRMADA' && (
                    <div
                      style={{
                        backgroundColor: '#eef7f5',
                        border: '1px solid #1f5c54',
                        borderRadius: '8px',
                        padding: '1.15rem',
                      }}
                    >
                      <h3 style={{ marginTop: 0, color: '#1f5c54' }}>
                        2. Confirmar entrega y cobrar saldo + depósito (RN-13)
                      </h3>

                      {(!identidadVerificada || !todasBicisAptas || !todasBicisConChecklistEntrega) && (
                        <p style={{ color: '#6e1922', fontWeight: 500, marginTop: 0 }}>
                          Requisitos pendientes para entregar:
                          {!identidadVerificada && ' • Confirmar identificación del titular.'}
                          {!todasBicisAptas && ' • Reemplazar bicicletas en mantenimiento.'}
                          {!todasBicisConChecklistEntrega && ' • Guardar checklist de entrega aprobado para cada bicicleta.'}
                        </p>
                      )}

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                          gap: '1rem',
                          marginBottom: '1rem',
                        }}
                      >
                        <div>
                          <label>Método cobro saldo ({money(reserva.saldoPendiente)}) *</label>
                          <select value={metodoSaldo} onChange={(e) => setMetodoSaldo(e.target.value)}>
                            <option value="TARJETA">TARJETA</option>
                            <option value="EFECTIVO">EFECTIVO</option>
                            <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                          </select>
                        </div>

                        {metodoSaldo === 'TARJETA' && (
                          <div>
                            <label>Últimos 4 dígitos (saldo) *</label>
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="4242"
                              value={ultimos4Saldo}
                              onChange={(e) => setUltimos4Saldo(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            />
                          </div>
                        )}

                        <div>
                          <label>Método depósito ({money(reserva.depositoTotal)}) *</label>
                          <select value={metodoDeposito} onChange={(e) => setMetodoDeposito(e.target.value)}>
                            <option value="TARJETA">TARJETA</option>
                            <option value="EFECTIVO">EFECTIVO</option>
                            <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                          </select>
                        </div>

                        {metodoDeposito === 'TARJETA' && (
                          <div>
                            <label>Últimos 4 dígitos (depósito) *</label>
                            <input
                              type="text"
                              maxLength={4}
                              placeholder="4242"
                              value={ultimos4Deposito}
                              onChange={(e) => setUltimos4Deposito(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            />
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={
                          entregaMut.isPending ||
                          !identidadVerificada ||
                          !todasBicisAptas ||
                          !todasBicisConChecklistEntrega
                        }
                        onClick={() =>
                          entregaMut.mutate({
                            metodoSaldo,
                            metodoDeposito,
                            ultimos4Saldo: metodoSaldo === 'TARJETA' ? ultimos4Saldo : null,
                            ultimos4Deposito: metodoDeposito === 'TARJETA' ? ultimos4Deposito : null,
                          })
                        }
                      >
                        {entregaMut.isPending ? 'Registrando entrega...' : 'Confirmar entrega y poner bicicletas EN_RENTA'}
                      </button>
                    </div>
                  )}

                  {/* ================= PASO 2 Y 3 DE DEVOLUCIÓN (JR-14) ================= */}
                  {reserva.estado === 'EN_CURSO' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      {/* 2. Cargo por daño opcional */}
                      <div
                        style={{
                          backgroundColor: '#fdf8f3',
                          border: '1px solid #d99b26',
                          borderRadius: '8px',
                          padding: '1.15rem',
                        }}
                      >
                        <h3 style={{ marginTop: 0 }}>2. Registrar cargo por daño (opcional, antes de cerrar devolución)</h3>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            cargoDanoMut.mutate({
                              idDetalleReserva: Number(danoForm.idDetalleReserva),
                              idDetalleRevision: danoForm.idDetalleRevision
                                ? Number(danoForm.idDetalleRevision)
                                : null,
                              descripcion: danoForm.descripcion,
                              monto: Number(danoForm.monto),
                            });
                          }}
                        >
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                              gap: '1rem',
                              marginBottom: '1rem',
                            }}
                          >
                            <div>
                              <label>Bicicleta afectada *</label>
                              <select
                                value={danoForm.idDetalleReserva}
                                onChange={(e) => setDanoForm({ ...danoForm, idDetalleReserva: e.target.value })}
                                required
                              >
                                {(reserva.bicicletas || []).map((b) => (
                                  <option key={b.idDetalleReserva} value={b.idDetalleReserva}>
                                    {b.codigoInterno} · {b.marca} {b.modelo}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label>Punto de revisión vinculado (opcional)</label>
                              <select
                                value={danoForm.idDetalleRevision}
                                onChange={(e) => setDanoForm({ ...danoForm, idDetalleRevision: e.target.value })}
                              >
                                <option value="">Sin punto específico</option>
                                {detallesRevDevolucion.map((d) => (
                                  <option key={d.idDetalleRevision} value={d.idDetalleRevision}>
                                    {d.codigoInterno} · {d.puntoNombre} ({d.resultado})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label>Descripción del daño *</label>
                              <input
                                type="text"
                                placeholder="Ej. Ajuste / cambio de chicote de freno"
                                value={danoForm.descripcion}
                                onChange={(e) => setDanoForm({ ...danoForm, descripcion: e.target.value })}
                                required
                              />
                            </div>

                            <div>
                              <label>Monto del cargo (MXN) *</label>
                              <input
                                type="number"
                                step="0.01"
                                min="1"
                                value={danoForm.monto}
                                onChange={(e) => setDanoForm({ ...danoForm, monto: e.target.value })}
                                required
                              />
                            </div>
                          </div>

                          <button type="submit" className="btn" disabled={cargoDanoMut.isPending}>
                            + Agregar cargo por daño
                          </button>
                        </form>

                        {(reserva.cargos || []).length > 0 && (
                          <div style={{ marginTop: '1rem' }}>
                            <strong>Cargos registrados actualmente:</strong>
                            <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.2rem' }}>
                              {reserva.cargos.map((c) => (
                                <li key={c.idCargo}>
                                  [{c.tipo}] <strong>{c.codigoInterno}</strong>: {c.descripcion} —{' '}
                                  <strong>{money(c.monto)}</strong>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* 3. Cerrar devolución y liquidar depósito */}
                      <div
                        style={{
                          backgroundColor: '#eef7f5',
                          border: '1px solid #1f5c54',
                          borderRadius: '8px',
                          padding: '1.15rem',
                        }}
                      >
                        <h3 style={{ marginTop: 0, color: '#1f5c54' }}>
                          3. Cerrar devolución y liquidar depósito (RN-12 · RN-16)
                        </h3>

                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '1rem',
                            marginBottom: '1rem',
                          }}
                        >
                          <div>
                            <label>Sucursal donde se recibe *</label>
                            <select value={sucursalDevReal} onChange={(e) => setSucursalDevReal(e.target.value)}>
                              {sucursales.map((s) => (
                                <option key={s.id ?? s.idSucursal} value={s.id ?? s.idSucursal}>
                                  {s.nombre}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label>Fecha y hora real de devolución *</label>
                            <input
                              type="datetime-local"
                              value={devolucionReal}
                              onChange={(e) => setDevolucionReal(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn"
                              style={{ marginTop: '0.4rem', padding: '0.25rem 0.6rem', fontSize: '0.82rem' }}
                              onClick={() => setDevolucionReal(sumarMinutosIso(reserva.finProgramado, 50))}
                            >
                              Simular +50 min de retraso (Demo)
                            </button>
                          </div>

                          <div>
                            <label>Método de liquidación *</label>
                            <select
                              value={metodoLiquidacion}
                              onChange={(e) => setMetodoLiquidacion(e.target.value)}
                            >
                              <option value="EFECTIVO">EFECTIVO</option>
                              <option value="TARJETA">TARJETA</option>
                              <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                            </select>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={devolucionMut.isPending}
                          onClick={() =>
                            devolucionMut.mutate({
                              idSucursalDevolucionReal: Number(sucursalDevReal),
                              metodoLiquidacion,
                              devolucionReal,
                            })
                          }
                        >
                          {devolucionMut.isPending ? 'Cerrando devolución...' : 'Finalizar devolución y liquidar depósito'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ================= RESUMEN DE LIQUIDACIÓN FINAL (JR-14) ================= */}
                  {liquidacionFinal && (
                    <div
                      style={{
                        marginTop: '1.5rem',
                        backgroundColor: '#faf6f0',
                        border: '2px solid #1f5c54',
                        borderRadius: '8px',
                        padding: '1.25rem',
                      }}
                    >
                      <h3 style={{ marginTop: 0, color: '#1f5c54' }}>
                        Resumen de cierre · {liquidacionFinal.folio} ({liquidacionFinal.estadoReserva})
                      </h3>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
                        <div>
                          <strong>Minutos de retraso:</strong> {liquidacionFinal.minutosRetraso} min
                        </div>
                        <div>
                          <strong>Recargo por retraso:</strong> {money(liquidacionFinal.totalCargosRetraso)}
                        </div>
                        <div>
                          <strong>Cargos por daños:</strong> {money(liquidacionFinal.totalCargosDano)}
                        </div>
                        <div>
                          <strong>Depósito inicial:</strong> {money(liquidacionFinal.depositoRetenidoInicial)}
                        </div>
                        <div style={{ color: '#1f5c54', fontSize: '1.05rem' }}>
                          <strong>Depósito devuelto al cliente:</strong> {money(liquidacionFinal.depositoDevuelto)}
                        </div>
                        {Number(liquidacionFinal.saldoPorCobrarCliente) > 0 && (
                          <div style={{ color: '#6e1922', fontSize: '1.05rem' }}>
                            <strong>Diferencia extra cobrada:</strong> {money(liquidacionFinal.saldoPorCobrarCliente)}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : null
            }
          </QueryState>
        )}
      </div>
    </>
  );
}