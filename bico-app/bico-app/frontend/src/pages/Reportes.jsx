import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import Pagination from '../components/admin/Pagination.jsx';
import { api } from '../api/endpoints.js';
import { fechaCorta, money } from '../lib/format.js';

const PALETA = {
  vino: '#6E1922',
  ocre: '#E0901A',
  agave: '#1B5E5A',
};

export default function Reportes() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [filtroAplicado, setFiltroAplicado] = useState({ desde: '', hasta: '' });

  // Paginación de tablas
  const [rollupPage, setRollupPage] = useState(1);
  const [rollupPageSize, setRollupPageSize] = useState(10);
  const [rankingPage, setRankingPage] = useState(1);
  const [rankingPageSize, setRankingPageSize] = useState(10);
  const [alertaPage, setAlertaPage] = useState(1);

  const ingresosQuery = useQuery({
    queryKey: ['reportes-ingresos', filtroAplicado.desde, filtroAplicado.hasta],
    queryFn: () => api.reportesIngresos(filtroAplicado),
  });

  const rankingQuery = useQuery({
    queryKey: ['reportes-ranking'],
    queryFn: api.reportesRanking,
  });

  const ocupacionQuery = useQuery({
    queryKey: ['reportes-ocupacion'],
    queryFn: api.reportesOcupacion,
  });

  const estadosQuery = useQuery({
    queryKey: ['reportes-estados'],
    queryFn: api.reportesResumenEstados,
  });

  const alertasQuery = useQuery({
    queryKey: ['reportes-alertas'],
    queryFn: api.reportesAlertasRevision,
  });

  const handleFiltrarFechas = (e) => {
    e.preventDefault();
    setRollupPage(1);
    setFiltroAplicado({ desde, hasta });
  };

  const limpiarFiltro = () => {
    setDesde('');
    setHasta('');
    setRollupPage(1);
    setFiltroAplicado({ desde: '', hasta: '' });
  };

  return (
    <>
      <style>{`
        .reportes-panel .table {
          width: 100%;
          border-collapse: separate;
          border-spacing: 0;
        }
        .reportes-panel .table th {
          text-align: left;
          padding: 0.85rem 1.05rem;
          background-color: #faf6f0;
          border-bottom: 2px solid #d6c7b2;
          white-space: nowrap;
          font-size: 0.9rem;
        }
        .reportes-panel .table td {
          padding: 0.9rem 1.05rem;
          border-bottom: 1px solid #eadfce;
          vertical-align: middle;
          line-height: 1.45;
        }
        .reportes-panel .table tbody tr:hover {
          background-color: #fcf9f4;
        }
      `}</style>

      <PageHeader
        titulo="Tablero de reportes"
        subtitulo="Ingresos, ocupación de sucursales, ranking de flotilla y alertas de mantenimiento preventivo."
      />

      <div className="container reportes-panel" style={{ maxWidth: '1200px', margin: '0 auto 3rem' }}>
        {/* ================= TARJETA DE ALERTA RN-15 ================= */}
        <div
          className="card"
          style={{
            borderLeft: `6px solid ${PALETA.vino}`,
            backgroundColor: '#fdf8f5',
            marginBottom: '2rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '0.75rem',
            }}
          >
            <div>
              <span
                className="badge"
                style={{ backgroundColor: PALETA.vino, color: '#fff', marginBottom: '0.35rem', display: 'inline-block' }}
              >
                ALERTA PREVENTIVA · RN-15
              </span>
              <h3 style={{ margin: 0 }}>Bicicletas con más de 15 días sin revisión periódica</h3>
            </div>
          </div>

          <QueryState
            query={alertasQuery}
            emptyText="Toda la flotilla tiene su revisión periódica al día (≤ 15 días)."
          >
            {(alertas) => {
              const lista = alertas || [];
              const pageSize = 5;
              const totalPages = Math.max(1, Math.ceil(lista.length / pageSize));
              const safePage = Math.min(alertaPage, totalPages);
              const paginadas = lista.slice((safePage - 1) * pageSize, safePage * pageSize);

              return (
                <>
                  <p style={{ fontSize: '0.92rem', marginTop: 0, marginBottom: '1rem' }}>
                    Se detectaron <strong>{lista.length}</strong> unidad(es) que requieren inspección preventiva en taller.
                  </p>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Categoría</th>
                          <th>Sucursal actual</th>
                          <th>Estado</th>
                          <th>Última revisión periódica</th>
                          <th>Días sin revisión</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginadas.map((a) => (
                          <tr key={a.idBicicleta}>
                            <td><strong>{a.codigoInterno}</strong></td>
                            <td>{a.tipoBicicleta}</td>
                            <td>{a.sucursalActual}</td>
                            <td><span className="badge">{a.estado}</span></td>
                            <td>
                              {a.ultimaRevisionPeriodica
                                ? fechaCorta(a.ultimaRevisionPeriodica)
                                : 'Sin revisión registrada'}
                            </td>
                            <td>
                              <span
                                className="badge"
                                style={{
                                  backgroundColor: (a.diasSinRevision ?? 999) > 30 ? PALETA.vino : PALETA.ocre,
                                  color: '#fff',
                                  fontWeight: 700,
                                }}
                              >
                                {a.diasSinRevision != null ? `${a.diasSinRevision} días` : 'Pendiente inicial'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    totalItems={lista.length}
                    pageSize={pageSize}
                    currentPage={safePage}
                    onPageChange={setAlertaPage}
                  />
                </>
              );
            }}
          </QueryState>
        </div>

        {/* ================= SECCIÓN GRÁFICAS RECHARTS ================= */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
            gap: '1.75rem',
            marginBottom: '2rem',
          }}
        >
          {/* GRÁFICA 1: INGRESOS POR MES */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Ingresos por mes (MXN)</h3>
            <p style={{ fontSize: '0.88rem', opacity: 0.8, marginTop: '-0.3rem', marginBottom: '1rem' }}>
              Rentas confirmadas, en curso y finalizadas según el periodo filtrado.
            </p>
            <QueryState query={ingresosQuery} emptyText="Sin datos de ingresos mensuales para graficar.">
              {(data) => {
                const serie = (data?.serieMensual || []).map((m) => ({
                  mes: m.mes,
                  Ingresos: Number(m.ingresoRenta || 0),
                  Reservas: Number(m.reservas || 0),
                }));

                if (serie.length === 0) {
                  return <p style={{ opacity: 0.75 }}>No hay ingresos registrados en el rango seleccionado.</p>;
                }

                return (
                  <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <BarChart data={serie} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                        <XAxis dataKey="mes" />
                        <YAxis />
                        <Tooltip formatter={(val, name) => (name === 'Ingresos' ? money(val) : val)} />
                        <Legend />
                        <Bar dataKey="Ingresos" name="Ingresos (MXN)" fill={PALETA.vino} radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Reservas" name="Reservas" fill={PALETA.ocre} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                );
              }}
            </QueryState>
          </div>

          {/* GRÁFICA 2: TOP BICICLETAS MÁS RENTADAS */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Top bicicletas más rentadas</h3>
            <p style={{ fontSize: '0.88rem', opacity: 0.8, marginTop: '-0.3rem', marginBottom: '1rem' }}>
              Unidades con mayor número de rentas acumuladas e ingresos generados.
            </p>
            <QueryState query={rankingQuery} emptyText="Sin datos de bicicletas para graficar.">
              {(ranking) => {
                const top8 = (ranking || []).slice(0, 8).map((b) => ({
                  codigo: b.codigoInterno,
                  Rentas: Number(b.vecesRentada || 0),
                  Horas: Number(b.horasRentadas || 0),
                }));

                return (
                  <div style={{ width: '100%', height: 300 }}>
                    <ResponsiveContainer>
                      <BarChart data={top8} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                        <XAxis dataKey="codigo" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Rentas" name="Veces rentada" fill={PALETA.agave} radius={[6, 6, 0, 0]} />
                        <Bar dataKey="Horas" name="Horas rentadas" fill={PALETA.ocre} radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                );
              }}
            </QueryState>
          </div>
        </div>

        {/* ================= GRÁFICA 3 + TABLA: OCUPACIÓN POR SUCURSAL ================= */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginTop: 0 }}>Ocupación y disponibilidad de flotilla por sucursal</h3>
          <QueryState query={ocupacionQuery} emptyText="No hay sucursales con inventario registrado.">
            {(ocupacion) => {
              const lista = ocupacion || [];
              const chartData = lista.map((o) => ({
                sucursal: o.sucursal,
                Disponibles: Number(o.disponibles || 0),
                'En renta': Number(o.enRenta || 0),
                'En taller': Number(o.enTaller || 0),
              }));

              return (
                <>
                  <div style={{ width: '100%', height: 260, marginBottom: '1.5rem' }}>
                    <ResponsiveContainer>
                      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5d9c6" />
                        <XAxis dataKey="sucursal" />
                        <YAxis allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Disponibles" fill={PALETA.agave} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="En renta" fill={PALETA.vino} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="En taller" fill={PALETA.ocre} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Sucursal</th>
                          <th>Total flotilla</th>
                          <th>Disponibles</th>
                          <th>En renta</th>
                          <th>En taller</th>
                          <th>Fuera servicio / Baja</th>
                          <th>Ocupación actual</th>
                        </tr>
                      </thead>
                      <tbody>
                        {lista.map((o) => (
                          <tr key={o.idSucursal}>
                            <td><strong>{o.sucursal}</strong></td>
                            <td>{o.totalBicicletas}</td>
                            <td style={{ color: PALETA.agave, fontWeight: 600 }}>{o.disponibles}</td>
                            <td style={{ color: PALETA.vino, fontWeight: 600 }}>{o.enRenta}</td>
                            <td>{o.enTaller}</td>
                            <td>{o.fueraServicio}</td>
                            <td>
                              <span className="badge">{o.porcentajeOcupacion}%</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              );
            }}
          </QueryState>
        </div>

        {/* ================= TABLA INGRESOS ROLLUP POR MES / SUCURSAL / TIPO ================= */}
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
              <h3 style={{ margin: 0 }}>Ingresos desglosados (ROLLUP por mes, sucursal y categoría)</h3>
              <p style={{ fontSize: '0.9rem', opacity: 0.85, margin: '0.25rem 0 0' }}>
                Filtra por rango de fechas o deja vacío para consultar todo el historial.
              </p>
            </div>

            <form
              onSubmit={handleFiltrarFechas}
              style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Desde
                </label>
                <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                  Hasta
                </label>
                <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-primary">
                Filtrar
              </button>
              {(filtroAplicado.desde || filtroAplicado.hasta) && (
                <button type="button" className="btn" onClick={limpiarFiltro}>
                  Limpiar
                </button>
              )}
            </form>
          </div>

          <QueryState query={ingresosQuery} emptyText="No se encontraron ingresos para el periodo seleccionado.">
            {(data) => {
              const filas = data?.detalleRollup || [];
              const totalPages = Math.max(1, Math.ceil(filas.length / rollupPageSize));
              const safePage = Math.min(rollupPage, totalPages);
              const paginadas = filas.slice((safePage - 1) * rollupPageSize, safePage * rollupPageSize);

              return (
                <>
                  <div
                    style={{
                      display: 'flex',
                      gap: '1.5rem',
                      flexWrap: 'wrap',
                      backgroundColor: '#faf6f0',
                      border: '1px solid #d6c7b2',
                      borderRadius: '8px',
                      padding: '0.85rem 1.15rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.85rem', opacity: 0.8 }}>Total ingresos en periodo: </span>
                      <strong style={{ fontSize: '1.1rem', color: PALETA.vino }}>
                        {money(data?.totalIngresosPeriodo || 0)}
                      </strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.85rem', opacity: 0.8 }}>Reservas contabilizadas: </span>
                      <strong style={{ fontSize: '1.1rem', color: PALETA.agave }}>
                        {data?.totalReservasPeriodo || 0}
                      </strong>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Mes</th>
                          <th>Sucursal</th>
                          <th>Tipo de bicicleta</th>
                          <th>Reservas</th>
                          <th>Unidades rentadas</th>
                          <th>Ingreso por renta</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginadas.map((f, idx) => {
                          const esSubtotal = f.nivelRollup > 0;
                          const esTotalGeneral = f.nivelRollup === 7;
                          return (
                            <tr
                              key={`${f.mes}-${f.sucursal}-${f.tipoBicicleta}-${idx}`}
                              style={{
                                backgroundColor: esTotalGeneral
                                  ? '#f3e7d8'
                                  : esSubtotal
                                  ? '#faf6f0'
                                  : undefined,
                                fontWeight: esSubtotal ? 700 : 400,
                              }}
                            >
                              <td>{f.mes}</td>
                              <td>{f.sucursal}</td>
                              <td>{f.tipoBicicleta}</td>
                              <td>{f.totalReservas}</td>
                              <td>{f.unidadesRentadas}</td>
                              <td style={{ whiteSpace: 'nowrap' }}>{money(f.ingresoRenta)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    totalItems={filas.length}
                    pageSize={rollupPageSize}
                    currentPage={safePage}
                    onPageChange={setRollupPage}
                    onPageSizeChange={(n) => {
                      setRollupPageSize(n);
                      setRollupPage(1);
                    }}
                  />
                </>
              );
            }}
          </QueryState>
        </div>

        {/* ================= TABLA RANKING COMPLETO DE BICICLETAS ================= */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ marginTop: 0 }}>Ranking de utilización por bicicleta (más y menos rentadas)</h3>
          <QueryState query={rankingQuery} emptyText="No hay bicicletas registradas.">
            {(ranking) => {
              const lista = ranking || [];
              const totalPages = Math.max(1, Math.ceil(lista.length / rankingPageSize));
              const safePage = Math.min(rankingPage, totalPages);
              const paginadas = lista.slice((safePage - 1) * rankingPageSize, safePage * rankingPageSize);

              return (
                <>
                  <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Código</th>
                          <th>Tipo</th>
                          <th>Marca / Modelo</th>
                          <th>Sucursal</th>
                          <th>Veces rentada</th>
                          <th>Horas</th>
                          <th>Ingreso generado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginadas.map((b, idx) => (
                          <tr key={b.idBicicleta}>
                            <td>{(safePage - 1) * rankingPageSize + idx + 1}</td>
                            <td><strong>{b.codigoInterno}</strong></td>
                            <td>{b.tipoBicicleta}</td>
                            <td>{b.marca} {b.modelo}</td>
                            <td>{b.sucursalActual}</td>
                            <td><strong>{b.vecesRentada}</strong></td>
                            <td>{b.horasRentadas} h</td>
                            <td style={{ whiteSpace: 'nowrap' }}>{money(b.ingresoGenerado)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Pagination
                    totalItems={lista.length}
                    pageSize={rankingPageSize}
                    currentPage={safePage}
                    onPageChange={setRankingPage}
                    onPageSizeChange={(n) => {
                      setRankingPageSize(n);
                      setRankingPage(1);
                    }}
                  />
                </>
              );
            }}
          </QueryState>
        </div>

        {/* ================= TABLA RESUMEN POR ESTADO DE RESERVA ================= */}
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Resumen financiero por estado de reserva</h3>
          <QueryState query={estadosQuery} emptyText="Aún no hay reservas registradas.">
            {(estados) => (
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Estado</th>
                      <th>Reservas</th>
                      <th>Bicicletas</th>
                      <th>Total estimado</th>
                      <th>Cargos extra</th>
                      <th>Ingreso neto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(estados || []).map((e) => (
                      <tr key={e.estado}>
                        <td><span className="badge">{e.estado}</span></td>
                        <td>{e.totalReservas}</td>
                        <td>{e.totalBicicletas}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{money(e.totalEstimado)}</td>
                        <td style={{ whiteSpace: 'nowrap' }}>{money(e.totalCargos)}</td>
                        <td style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{money(e.ingresoNeto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </QueryState>
        </div>
      </div>
    </>
  );
}