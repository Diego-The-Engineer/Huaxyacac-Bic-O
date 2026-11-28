import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/endpoints.js';
import { fechaHoraCorta, money } from '../lib/format.js';

const COLOR_ESTADO = {
  PENDIENTE_PAGO: '#d99b26',
  CONFIRMADA: '#1f5c54',
  EN_CURSO: '#1d4ed8',
  COMPLETADA: '#4b5563',
  CANCELADA: '#6e1922',
  NO_PRESENTACION: '#7f1d1d',
};

export default function MisReservas() {
  const [reservas, setReservas] = useState([]);
  const [detalleAbierto, setDetalleAbierto] = useState(null);
  const [resultadoCancelacion, setResultadoCancelacion] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [procesandoFolio, setProcesandoFolio] = useState('');
  const [error, setError] = useState('');

  const cargar = () => {
    setCargando(true);
    api.misReservas()
      .then((lista) => setReservas(lista || []))
      .catch((err) => setError(err?.mensaje || err?.message || 'No se pudieron cargar tus reservas.'))
      .finally(() => setCargando(false));
  };

  useEffect(() => {
    cargar();
  }, []);

  const verDetalle = async (folio) => {
    setError('');
    if (detalleAbierto?.resumen?.folio === folio) {
      setDetalleAbierto(null);
      return;
    }
    setProcesandoFolio(folio);
    try {
      const det = await api.detalleReserva(folio);
      setDetalleAbierto(det);
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo obtener el detalle de la reserva.');
    } finally {
      setProcesandoFolio('');
    }
  };

  const handleCancelar = async (folio) => {
    const confirmado = window.confirm(
      `¿Deseas cancelar la reserva ${folio}?\n\n` +
      'Política RN-10:\n' +
      '• Con más de 24 h de anticipación: reembolso del 100 % del anticipo.\n' +
      '• Entre 24 h y 2 h antes: reembolso del 50 %.\n' +
      '• Con menos de 2 h: sin reembolso.'
    );
    if (!confirmado) return;

    setError('');
    setProcesandoFolio(folio);
    try {
      const res = await api.cancelarReserva(folio);
      setResultadoCancelacion(res);
      if (detalleAbierto?.resumen?.folio === folio) {
        setDetalleAbierto(null);
      }
      cargar();
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo cancelar la reserva.');
    } finally {
      setProcesandoFolio('');
    }
  };

  return (
    <>
      <PageHeader titulo="Mis reservas" subtitulo="Consulta el estado de tus reservas, pagos y cancelaciones." />

      <div className="container" style={{ maxWidth: '1040px', margin: '0 auto 3rem' }}>
        {error && (
          <div
            role="alert"
            style={{
              backgroundColor: '#fdecea',
              color: '#6e1922',
              border: '1px solid #6e1922',
              padding: '0.9rem 1.1rem',
              borderRadius: '8px',
              marginBottom: '1.25rem',
            }}
          >
            {error}
          </div>
        )}

        {resultadoCancelacion && (
          <div
            style={{
              backgroundColor: '#f8f1e7',
              border: '1px solid #d99b26',
              padding: '1rem 1.25rem',
              borderRadius: '8px',
              marginBottom: '1.25rem',
            }}
          >
            <strong>Reserva {resultadoCancelacion.folio} cancelada (RN-10):</strong>{' '}
            Monto reembolsado: <strong>{money(resultadoCancelacion.montoReembolso)}</strong> ·{' '}
            Monto retenido: <strong>{money(resultadoCancelacion.montoRetenido)}</strong>
          </div>
        )}

        {cargando ? (
          <div className="card">Cargando tus reservas...</div>
        ) : reservas.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
            <p>Aún no tienes reservas registradas.</p>
            <Link to="/reservar" className="btn btn-primary">Hacer mi primera reserva</Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {reservas.map((r) => {
              const puedeCancelar = r.estado === 'PENDIENTE_PAGO' || r.estado === 'CONFIRMADA';
              const esAbierto = detalleAbierto?.resumen?.folio === r.folio;

              return (
                <div key={r.idReserva} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '1.1rem', color: '#6e1922' }}>{r.folio}</strong>{' '}
                      <span
                        className="badge"
                        style={{
                          backgroundColor: COLOR_ESTADO[r.estado] || '#374151',
                          color: '#fff',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '999px',
                          fontSize: '0.8rem',
                          marginLeft: '0.4rem',
                        }}
                      >
                        {r.estado}
                      </span>
                      <div style={{ marginTop: '0.4rem', fontSize: '0.95rem' }}>
                        <strong>Recogida:</strong> {r.sucursalRecogida} ({fechaHoraCorta(r.inicioProgramado)}) ·{' '}
                        <strong>Devolución:</strong> {r.sucursalDevolucion} ({fechaHoraCorta(r.finProgramado)})
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div><strong>Total:</strong> {money(r.total)}</div>
                      <div style={{ fontSize: '0.9rem' }}>
                        Pagado: <strong>{money(r.pagado)}</strong> · Saldo: <strong>{money(r.saldo)}</strong>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                    <button
                      type="button"
                      className="btn"
                      disabled={procesandoFolio === r.folio}
                      onClick={() => verDetalle(r.folio)}
                    >
                      {esAbierto ? 'Ocultar detalle' : 'Ver detalle'}
                    </button>

                    {r.estado === 'PENDIENTE_PAGO' && (
                      <Link to={`/pago/${r.folio}`} className="btn btn-primary">
                        Pagar anticipo (30 %)
                      </Link>
                    )}

                    {puedeCancelar && (
                      <button
                        type="button"
                        className="btn"
                        style={{ borderColor: '#6e1922', color: '#6e1922' }}
                        disabled={procesandoFolio === r.folio}
                        onClick={() => handleCancelar(r.folio)}
                      >
                        Cancelar reserva
                      </button>
                    )}
                  </div>

                  {esAbierto && (
                    <div
                      style={{
                        marginTop: '1rem',
                        paddingTop: '1rem',
                        borderTop: '1px solid #d6c7b2',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '1rem',
                      }}
                    >
                      <div>
                        <h4 style={{ marginTop: 0 }}>Bicicletas reservadas</h4>
                        <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                          {(detalleAbierto.bicicletas || []).map((b) => (
                            <li key={b.idBicicleta}>
                              <strong>{b.codigo}</strong> · {b.tipo} — {b.marca} {b.modelo} ({b.color}, talla {b.talla})
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 style={{ marginTop: 0 }}>Historial de pagos</h4>
                        {(detalleAbierto.pagos || []).length === 0 ? (
                          <p style={{ margin: 0, opacity: 0.8 }}>Sin pagos registrados todavía.</p>
                        ) : (
                          <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                            {detalleAbierto.pagos.map((p) => (
                              <li key={p.idPago}>
                                <strong>{p.concepto}</strong>: {money(p.monto)} ({p.metodo}
                                {p.ultimos4 ? ` •••• ${p.ultimos4}` : ''}) · Ref. {p.referencia}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}