import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import { api } from '../api/endpoints.js';
import { fechaHoraCorta, money } from '../lib/format.js';

export default function Taller() {
  const qc = useQueryClient();
  const bicisQuery = useQuery({ queryKey: ['taller-bicicletas'], queryFn: api.tallerBicicletas });

  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  // Formularios por bicicleta / orden
  const [abrirForm, setAbrirForm] = useState({});
  const [refForm, setRefForm] = useState({});
  const [cierreForm, setCierreForm] = useState({});

  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['taller-bicicletas'] });
    qc.invalidateQueries({ queryKey: ['admin-bicicletas'] });
  };

  const abrirOrdenMut = useMutation({
    mutationFn: api.tallerAbrirOrden,
    onSuccess: (res) => {
      setAlerta({ tipo: 'ok', texto: `${res?.message || 'Orden abierta.'} (#${res?.idOrden})` });
      refrescar();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo abrir la orden de mantenimiento.' }),
  });

  const agregarRefMut = useMutation({
    mutationFn: ({ idOrden, body }) => api.tallerAgregarRefaccion(idOrden, body),
    onSuccess: (res, vars) => {
      setAlerta({ tipo: 'ok', texto: res?.message || 'Refacción agregada.' });
      setRefForm((prev) => ({ ...prev, [vars.idOrden]: { descripcion: '', cantidad: '1', costoUnitario: '' } }));
      refrescar();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo registrar la refacción.' }),
  });

  const cerrarOrdenMut = useMutation({
    mutationFn: ({ idOrden, body }) => api.tallerCerrarOrden(idOrden, body),
    onSuccess: (res) => {
      setAlerta({ tipo: 'ok', texto: res?.message || 'Orden cerrada correctamente.' });
      refrescar();
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo cerrar la orden.' }),
  });

  return (
    <>
      <style>{`
        .taller-panel label {
          display: block;
          margin-bottom: 0.35rem;
          font-weight: 600;
          font-size: 0.88rem;
        }
        .taller-panel input,
        .taller-panel select {
          display: block;
          width: 100%;
          box-sizing: border-box;
        }
        .taller-panel .table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }
        .taller-panel .table th {
          text-align: left;
          padding: 0.75rem 0.95rem;
          background-color: #faf6f0;
          border-bottom: 2px solid #d6c7b2;
        }
        .taller-panel .table td {
          padding: 0.8rem 0.95rem;
          border-bottom: 1px solid #eadfce;
        }
      `}</style>

      <PageHeader
        titulo="Taller y mantenimiento"
        subtitulo="Gestión de bicicletas en revisión o mantenimiento, refacciones y cierre técnico."
      />

      <div className="container taller-panel" style={{ maxWidth: '1120px', margin: '0 auto 3rem' }}>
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

        <QueryState
          query={bicisQuery}
          emptyText="No hay bicicletas en revisión ni en mantenimiento en este momento."
        >
          {(bicis) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
              {(bicis || []).map((b) => {
                const orden = b.ordenAbierta;
                const fAbrir = abrirForm[b.idBicicleta] || {
                  descripcionTrabajo: b.resumenUltimaRevision || '',
                  costoManoObra: '150',
                };
                const fRef = orden
                  ? refForm[orden.idOrdenMantenimiento] || { descripcion: '', cantidad: '1', costoUnitario: '' }
                  : null;
                const fCierre = orden
                  ? cierreForm[orden.idOrdenMantenimiento] || {
                      resultado: 'DISPONIBLE',
                      costoManoObra: String(orden.costoManoObra ?? 0),
                    }
                  : null;

                return (
                  <div
                    key={b.idBicicleta}
                    className="card"
                    style={{ borderLeft: `6px solid ${orden ? '#e0901a' : '#6e1922'}` }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        marginBottom: '1rem',
                      }}
                    >
                      <div>
                        <h3 style={{ margin: 0 }}>
                          {b.codigoInterno} · {b.tipoBicicleta} ({b.marca} {b.modelo}, {b.color})
                        </h3>
                        <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', opacity: 0.85 }}>
                          Serie: <strong>{b.numeroSerie}</strong> · Sucursal: <strong>{b.sucursalActual}</strong>
                        </p>
                      </div>
                      <span className="badge">{b.estado}</span>
                    </div>

                    {b.resumenUltimaRevision && (
                      <div
                        style={{
                          backgroundColor: '#fdf8f3',
                          border: '1px solid #e2d6c5',
                          borderRadius: '6px',
                          padding: '0.7rem 0.95rem',
                          marginBottom: '1rem',
                          fontSize: '0.9rem',
                        }}
                      >
                        <strong>Última revisión (#{b.ultimaRevisionConFallaId}):</strong> {b.resumenUltimaRevision}
                      </div>
                    )}

                    {!orden ? (
                      /* ================= ABRIR ORDEN DE MANTENIMIENTO ================= */
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          abrirOrdenMut.mutate({
                            idBicicleta: b.idBicicleta,
                            idRevision: b.ultimaRevisionConFallaId || null,
                            descripcionTrabajo: fAbrir.descripcionTrabajo,
                            costoManoObra: Number(fAbrir.costoManoObra),
                          });
                        }}
                        style={{
                          backgroundColor: '#faf6f0',
                          border: '1px solid #d6c7b2',
                          borderRadius: '8px',
                          padding: '1rem',
                        }}
                      >
                        <h4 style={{ marginTop: 0 }}>Abrir orden de mantenimiento</h4>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: '1rem',
                            marginBottom: '1rem',
                          }}
                        >
                          <div style={{ gridColumn: 'span 2' }}>
                            <label>Descripción del trabajo *</label>
                            <input
                              type="text"
                              placeholder="Diagnóstico y reparación..."
                              value={fAbrir.descripcionTrabajo}
                              onChange={(e) =>
                                setAbrirForm({
                                  ...abrirForm,
                                  [b.idBicicleta]: { ...fAbrir, descripcionTrabajo: e.target.value },
                                })
                              }
                              required
                            />
                          </div>
                          <div>
                            <label>Mano de obra inicial (MXN) *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={fAbrir.costoManoObra}
                              onChange={(e) =>
                                setAbrirForm({
                                  ...abrirForm,
                                  [b.idBicicleta]: { ...fAbrir, costoManoObra: e.target.value },
                                })
                              }
                              required
                            />
                          </div>
                        </div>
                        <button type="submit" className="btn btn-primary" disabled={abrirOrdenMut.isPending}>
                          Abrir orden en taller
                        </button>
                      </form>
                    ) : (
                      /* ================= ORDEN ABIERTA: REFACCIONES + COSTO + CIERRE ================= */
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div
                          style={{
                            backgroundColor: '#faf6f0',
                            border: '1px solid #d6c7b2',
                            borderRadius: '8px',
                            padding: '1rem',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '0.75rem',
                              marginBottom: '0.75rem',
                            }}
                          >
                            <div>
                              <strong>Orden #{orden.idOrdenMantenimiento}</strong> · Responsable: {orden.responsable}
                              <div style={{ fontSize: '0.86rem', opacity: 0.85 }}>
                                Inicio: {fechaHoraCorta(orden.fechaInicio)} · Trabajo: {orden.descripcionTrabajo}
                              </div>
                            </div>

                            <div style={{ textAlign: 'right' }}>
                              <div>Mano de obra: <strong>{money(orden.costoManoObra)}</strong></div>
                              <div>Refacciones: <strong>{money(orden.totalRefacciones)}</strong></div>
                              <div style={{ color: '#6e1922', fontSize: '1.05rem' }}>
                                <strong>Costo acumulado: {money(orden.costoTotalAcumulado)}</strong>
                              </div>
                            </div>
                          </div>

                          {/* Tabla de refacciones */}
                          {(orden.refacciones || []).length > 0 && (
                            <div style={{ overflowX: 'auto', marginBottom: '1rem' }}>
                              <table className="table">
                                <thead>
                                  <tr>
                                    <th>Refacción</th>
                                    <th>Cantidad</th>
                                    <th>Costo unitario</th>
                                    <th>Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {orden.refacciones.map((ref) => (
                                    <tr key={ref.idRefaccion}>
                                      <td>{ref.descripcion}</td>
                                      <td>{ref.cantidad}</td>
                                      <td>{money(ref.costoUnitario)}</td>
                                      <td><strong>{money(ref.subtotal)}</strong></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {/* Agregar refacción */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              agregarRefMut.mutate({
                                idOrden: orden.idOrdenMantenimiento,
                                body: {
                                  descripcion: fRef.descripcion,
                                  cantidad: Number(fRef.cantidad),
                                  costoUnitario: Number(fRef.costoUnitario),
                                },
                              });
                            }}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                              gap: '0.85rem',
                              alignItems: 'flex-end',
                            }}
                          >
                            <div style={{ gridColumn: 'span 2' }}>
                              <label>Agregar refacción *</label>
                              <input
                                type="text"
                                placeholder="Ej. Chicote de freno trasero / Zapata"
                                value={fRef.descripcion}
                                onChange={(e) =>
                                  setRefForm({
                                    ...refForm,
                                    [orden.idOrdenMantenimiento]: { ...fRef, descripcion: e.target.value },
                                  })
                                }
                                required
                              />
                            </div>
                            <div>
                              <label>Cantidad *</label>
                              <input
                                type="number"
                                min="1"
                                value={fRef.cantidad}
                                onChange={(e) =>
                                  setRefForm({
                                    ...refForm,
                                    [orden.idOrdenMantenimiento]: { ...fRef, cantidad: e.target.value },
                                  })
                                }
                                required
                              />
                            </div>
                            <div>
                              <label>Costo unitario (MXN) *</label>
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={fRef.costoUnitario}
                                onChange={(e) =>
                                  setRefForm({
                                    ...refForm,
                                    [orden.idOrdenMantenimiento]: { ...fRef, costoUnitario: e.target.value },
                                  })
                                }
                                required
                              />
                            </div>
                            <button type="submit" className="btn" disabled={agregarRefMut.isPending}>
                              + Agregar refacción
                            </button>
                          </form>
                        </div>

                        {/* Cerrar orden de mantenimiento */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            cerrarOrdenMut.mutate({
                              idOrden: orden.idOrdenMantenimiento,
                              body: {
                                resultado: fCierre.resultado,
                                costoManoObra: Number(fCierre.costoManoObra),
                              },
                            });
                          }}
                          style={{
                            backgroundColor: '#eef7f5',
                            border: '1px solid #1f5c54',
                            borderRadius: '8px',
                            padding: '1rem',
                            display: 'flex',
                            gap: '1rem',
                            flexWrap: 'wrap',
                            alignItems: 'flex-end',
                          }}
                        >
                          <div style={{ minWidth: '210px' }}>
                            <label>Resultado al cerrar orden *</label>
                            <select
                              value={fCierre.resultado}
                              onChange={(e) =>
                                setCierreForm({
                                  ...cierreForm,
                                  [orden.idOrdenMantenimiento]: { ...fCierre, resultado: e.target.value },
                                })
                              }
                            >
                              <option value="DISPONIBLE">DISPONIBLE (regresa a flotilla)</option>
                              <option value="FUERA_SERVICIO">FUERA_SERVICIO</option>
                              <option value="BAJA">BAJA definitiva</option>
                            </select>
                          </div>

                          <div style={{ minWidth: '190px' }}>
                            <label>Mano de obra final (MXN) *</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={fCierre.costoManoObra}
                              onChange={(e) =>
                                setCierreForm({
                                  ...cierreForm,
                                  [orden.idOrdenMantenimiento]: { ...fCierre, costoManoObra: e.target.value },
                                })
                              }
                              required
                            />
                          </div>

                          <button type="submit" className="btn btn-primary" disabled={cerrarOrdenMut.isPending}>
                            Cerrar orden de mantenimiento
                          </button>
                        </form>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </QueryState>
      </div>
    </>
  );
}