import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/endpoints.js';
import { fechaHoraCorta, money } from '../lib/format.js';

export default function PagoAnticipo() {
  const { folio } = useParams();

  const [detalle, setDetalle] = useState(null);
  const [comprobante, setComprobante] = useState(null);
  const [metodo, setMetodo] = useState('TARJETA');
  const [ultimos4, setUltimos4] = useState('');
  const [cargando, setCargando] = useState(true);
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    api.detalleReserva(folio)
      .then((data) => {
        if (activo) setDetalle(data);
      })
      .catch((err) => {
        if (activo) setError(err?.mensaje || err?.message || 'No se pudo cargar el detalle de la reserva.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [folio]);

  const handlePagar = async (e) => {
    e.preventDefault();
    setError('');

    if (metodo === 'TARJETA' && !/^\d{4}$/.test(ultimos4.trim())) {
      setError('Ingresa únicamente los últimos 4 dígitos de la tarjeta.');
      return;
    }

    setPagando(true);
    try {
      const resp = await api.pagarAnticipo(folio, {
        metodo,
        ultimos4: metodo === 'TARJETA' ? ultimos4.trim() : '',
      });
      setComprobante(resp);
    } catch (err) {
      setError(err?.mensaje || err?.message || 'No se pudo registrar el pago del anticipo.');
    } finally {
      setPagando(false);
    }
  };

  const resumen = detalle?.resumen;
  const anticipoCalculado = resumen ? Number((resumen.total * 0.3).toFixed(2)) : 0;

  return (
    <>
      <PageHeader titulo={`Pago de anticipo · ${folio}`} subtitulo="Confirma tu reserva cubriendo el 30 % de anticipo (RN-08)." />

      <div className="container" style={{ maxWidth: '760px', margin: '0 auto 3rem' }}>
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
              fontWeight: 500,
            }}
          >
            {error}
          </div>
        )}

        {cargando ? (
          <div className="card">Cargando información de la reserva...</div>
        ) : comprobante ? (
          <div className="card">
            <h3 style={{ color: '#1f5c54', marginTop: 0 }}>✓ Anticipo registrado y reserva confirmada</h3>
            <p><strong>Folio:</strong> {comprobante.folio}</p>
            <p><strong>Referencia de operación:</strong> {comprobante.referencia}</p>
            <p><strong>Método de pago:</strong> {comprobante.metodo}</p>
            <hr style={{ border: 'none', borderTop: '1px solid #d6c7b2', margin: '0.85rem 0' }} />
            <p><strong>Total de la reserva:</strong> {money(comprobante.total)}</p>
            <p style={{ color: '#1f5c54', fontWeight: 700 }}>
              Anticipo pagado: {money(comprobante.anticipo)}
            </p>
            <p><strong>Saldo pendiente al recoger:</strong> {money(comprobante.saldo)}</p>

            <div style={{ marginTop: '1.5rem' }}>
              <Link to="/mis-reservas" className="btn btn-primary">
                Ir a Mis reservas →
              </Link>
            </div>
          </div>
        ) : resumen ? (
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Resumen de la reserva</h3>
            <p><strong>Estado actual:</strong> {resumen.estado}</p>
            <p><strong>Recogida:</strong> {resumen.sucursalRecogida} ({fechaHoraCorta(resumen.inicioProgramado)})</p>
            <p><strong>Devolución:</strong> {resumen.sucursalDevolucion} ({fechaHoraCorta(resumen.finProgramado)})</p>
            <p>
              <strong>Bicicletas ({detalle.bicicletas?.length || 0}):</strong>{' '}
              {(detalle.bicicletas || []).map((b) => `${b.codigo} (${b.marca} ${b.modelo})`).join(', ')}
            </p>
            <p><strong>Total de la renta:</strong> {money(resumen.total)}</p>
            <p style={{ fontSize: '1.1rem', color: '#6e1922', fontWeight: 700 }}>
              Anticipo a cubrir (30 %): {money(anticipoCalculado)}
            </p>

            {resumen.estado !== 'PENDIENTE_PAGO' ? (
              <div style={{ marginTop: '1rem' }}>
                <p>Esta reserva ya no tiene anticipo pendiente de pago.</p>
                <Link to="/mis-reservas" className="btn btn-primary">Ver mis reservas</Link>
              </div>
            ) : (
              <form onSubmit={handlePagar} style={{ marginTop: '1.5rem' }}>
                <h4>Datos del pago simulado</h4>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1.25rem',
                  }}
                >
                  <div>
                    <label htmlFor="metodo">Método de pago *</label>
                    <select id="metodo" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                      <option value="TARJETA">Tarjeta de crédito / débito</option>
                      <option value="TRANSFERENCIA">Transferencia SPEI</option>
                      <option value="EFECTIVO">Efectivo en sucursal</option>
                    </select>
                  </div>

                  {metodo === 'TARJETA' && (
                    <div>
                      <label htmlFor="ultimos4">Últimos 4 dígitos de la tarjeta *</label>
                      <input
                        id="ultimos4"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        placeholder="Ej. 4242"
                        value={ultimos4}
                        onChange={(e) => setUltimos4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        required
                      />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                  <Link to="/mis-reservas" className="btn">Pagar más tarde</Link>
                  <button type="submit" className="btn btn-primary" disabled={pagando}>
                    {pagando ? 'Procesando pago...' : `Confirmar pago de ${money(anticipoCalculado)}`}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}