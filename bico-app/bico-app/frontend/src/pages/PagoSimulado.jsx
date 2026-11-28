import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import { api } from '../api/endpoints.js';
import { fechaHoraCorta, money } from '../lib/format.js';

function formatearTarjeta(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 16);
  return digitos.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatearVencimiento(valor) {
  const digitos = valor.replace(/\D/g, '').slice(0, 4);
  if (digitos.length <= 2) return digitos;
  return `${digitos.slice(0, 2)}/${digitos.slice(2)}`;
}

export default function PagoSimulado() {
  const { folio } = useParams();

  const [detalle, setDetalle] = useState(null);
  const [comprobante, setComprobante] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState('');

  const [metodo, setMetodo] = useState('TARJETA');
  const [titular, setTitular] = useState('');
  const [numeroTarjeta, setNumeroTarjeta] = useState('');
  const [vencimiento, setVencimiento] = useState('');
  const [cvv, setCvv] = useState('');

  useEffect(() => {
    let activo = true;
    api.detalleReserva(folio)
      .then((data) => {
        if (!activo) return;
        setDetalle(data);

        // Si la reserva ya tiene el anticipo cubierto, reconstruye el comprobante para permitir reimpresión
        if (data?.resumen && data.resumen.estado !== 'PENDIENTE_PAGO' && data.pagos?.length > 0) {
          const primerPago = data.pagos[0];
          setComprobante({
            folio: data.resumen.folio,
            metodo: primerPago.metodo,
            ultimos4: primerPago.ultimos4,
            referencia: primerPago.referencia,
            total: data.resumen.total,
            anticipo: data.resumen.pagado,
            saldo: data.resumen.saldo,
          });
        }
      })
      .catch((err) => {
        if (activo) setError(err?.message || 'No se pudo cargar la reserva.');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [folio]);

  const validarFormulario = () => {
    if (metodo !== 'TARJETA') return null;

    const digitos = numeroTarjeta.replace(/\D/g, '');
    if (titular.trim().length < 3) {
      return 'Ingresa el nombre del titular de la tarjeta.';
    }
    if (digitos.length !== 16) {
      return 'El número de tarjeta debe tener 16 dígitos.';
    }
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vencimiento)) {
      return 'Ingresa una fecha de vencimiento válida (MM/AA).';
    }
    if (!/^\d{3,4}$/.test(cvv)) {
      return 'Ingresa un código de seguridad (CVV) de 3 o 4 dígitos.';
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const msgError = validarFormulario();
    if (msgError) {
      setError(msgError);
      return;
    }

    // Seguridad: jamás se envía el número completo, vencimiento ni CVV al servidor
    const ultimos4 = metodo === 'TARJETA'
      ? numeroTarjeta.replace(/\D/g, '').slice(-4)
      : null;

    setPagando(true);
    try {
      const resp = await api.pagarAnticipo(folio, { metodo, ultimos4 });
      setComprobante({ ...resp, ultimos4 });
    } catch (err) {
      setError(err?.message || 'No se pudo procesar el pago del anticipo.');
    } finally {
      setPagando(false);
    }
  };

  const resumen = detalle?.resumen;
  const bicicletas = detalle?.bicicletas || [];
  const anticipoEstimado = resumen ? Number((resumen.total * 0.3).toFixed(2)) : 0;

  return (
    <>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #comprobante-imprimible,
          #comprobante-imprimible * {
            visibility: visible;
          }
          #comprobante-imprimible {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: 1px solid #333 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="no-print">
        <PageHeader
          titulo={`Pago de anticipo · ${folio}`}
          subtitulo="Cubre el 30 % de anticipo para confirmar tu reserva (RN-08)."
        />
      </div>

      <div className="container" style={{ maxWidth: '820px', margin: '0 auto 3rem' }}>
        {error && (
          <div
            role="alert"
            className="no-print"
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
          <div className="card">Cargando datos de la reserva...</div>
        ) : comprobante && resumen ? (
          /* ================= COMPROBANTE IMPRIMIBLE ================= */
          <div id="comprobante-imprimible" className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '1rem',
                borderBottom: '2px solid #6e1922',
                paddingBottom: '1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: '#6e1922' }}>HUAXYACAC BIC-O</h2>
                <p style={{ margin: '0.2rem 0 0', fontSize: '0.9rem', opacity: 0.85 }}>
                  Comprobante de Reserva y Anticipo
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.85rem', opacity: 0.8 }}>FOLIO DE RESERVA</div>
                <strong style={{ fontSize: '1.25rem', color: '#1f5c54' }}>{comprobante.folio}</strong>
                <div style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>
                  Ref. pago: <strong>{comprobante.referencia}</strong>
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1rem',
                marginBottom: '1.25rem',
              }}
            >
              <div>
                <h4 style={{ margin: '0 0 0.4rem' }}>Itinerario</h4>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>Recogida:</strong> {resumen.sucursalRecogida}
                  <br />
                  <span>{fechaHoraCorta(resumen.inicioProgramado)}</span>
                </p>
                <p style={{ margin: '0.5rem 0 0' }}>
                  <strong>Devolución:</strong> {resumen.sucursalDevolucion}
                  <br />
                  <span>{fechaHoraCorta(resumen.finProgramado)}</span>
                </p>
              </div>

              <div>
                <h4 style={{ margin: '0 0 0.4rem' }}>Bicicletas reservadas ({bicicletas.length})</h4>
                <ul style={{ margin: 0, paddingLeft: '1.2rem' }}>
                  {bicicletas.map((b) => (
                    <li key={b.idBicicleta}>
                      <strong>{b.codigo}</strong> · {b.tipo} — {b.marca} {b.modelo} ({b.color}, {b.talla})
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#faf6f0',
                border: '1px solid #d6c7b2',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span>Método de pago:</span>
                <strong>
                  {comprobante.metodo}
                  {comprobante.ultimos4 ? ` (•••• ${comprobante.ultimos4})` : ''}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                <span>Total estimado de la renta:</span>
                <strong>{money(comprobante.total)}</strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginBottom: '0.4rem',
                  color: '#1f5c54',
                }}
              >
                <span>Anticipo pagado (30 %):</span>
                <strong>{money(comprobante.anticipo)}</strong>
              </div>
              <hr style={{ border: 'none', borderTop: '1px solid #d6c7b2', margin: '0.6rem 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
                <span>Saldo pendiente al recoger:</span>
                <strong style={{ color: '#6e1922' }}>{money(comprobante.saldo)}</strong>
              </div>
            </div>

            <div
              className="no-print"
              style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}
            >
              <button type="button" className="btn" onClick={() => window.print()}>
                Imprimir comprobante
              </button>
              <Link to="/mis-reservas" className="btn btn-primary">
                Ir a Mis reservas →
              </Link>
            </div>
          </div>
        ) : resumen ? (
          /* ================= FORMULARIO DE PAGO SIMULADO ================= */
          <div className="card">
            <div
              style={{
                backgroundColor: '#faf6f0',
                border: '1px solid #e2d6c5',
                borderRadius: '8px',
                padding: '1rem',
                marginBottom: '1.5rem',
              }}
            >
              <h3 style={{ marginTop: 0 }}>Resumen de la reserva {resumen.folio}</h3>
              <p style={{ margin: '0.3rem 0' }}>
                <strong>Recogida:</strong> {resumen.sucursalRecogida} ({fechaHoraCorta(resumen.inicioProgramado)})
              </p>
              <p style={{ margin: '0.3rem 0' }}>
                <strong>Devolución:</strong> {resumen.sucursalDevolucion} ({fechaHoraCorta(resumen.finProgramado)})
              </p>
              <p style={{ margin: '0.3rem 0' }}>
                <strong>Bicicletas ({bicicletas.length}):</strong>{' '}
                {bicicletas.map((b) => `${b.codigo} (${b.marca} ${b.modelo})`).join(', ')}
              </p>
              <p style={{ margin: '0.5rem 0 0' }}>
                <strong>Total de renta:</strong> {money(resumen.total)} ·{' '}
                <span style={{ color: '#6e1922', fontWeight: 700 }}>
                  Anticipo a pagar (30 %): {money(anticipoEstimado)}
                </span>
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <h3>Datos de pago simulado</h3>
              <p style={{ fontSize: '0.9rem', opacity: 0.85, marginTop: '-0.5rem' }}>
                Entorno de demostración: no ingreses datos bancarios reales. Solo se registrarán los últimos 4 dígitos.
              </p>

              <div style={{ maxWidth: '320px', marginBottom: '1rem' }}>
                <label htmlFor="metodo">Método de pago *</label>
                <select
                  id="metodo"
                  value={metodo}
                  onChange={(e) => {
                    setMetodo(e.target.value);
                    setError('');
                  }}
                >
                  <option value="TARJETA">Tarjeta de crédito / débito</option>
                  <option value="TRANSFERENCIA">Transferencia SPEI</option>
                  <option value="EFECTIVO">Efectivo en sucursal</option>
                </select>
              </div>

              {metodo === 'TARJETA' && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1.5rem',
                  }}
                >
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label htmlFor="titular">Nombre del titular *</label>
                    <input
                      id="titular"
                      type="text"
                      placeholder="Como aparece en la tarjeta"
                      value={titular}
                      onChange={(e) => setTitular(e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="numeroTarjeta">Número de tarjeta (16 dígitos) *</label>
                    <input
                      id="numeroTarjeta"
                      type="text"
                      inputMode="numeric"
                      placeholder="4242 4242 4242 4242"
                      value={numeroTarjeta}
                      onChange={(e) => setNumeroTarjeta(formatearTarjeta(e.target.value))}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="vencimiento">Vencimiento (MM/AA) *</label>
                    <input
                      id="vencimiento"
                      type="text"
                      inputMode="numeric"
                      placeholder="12/28"
                      value={vencimiento}
                      onChange={(e) => setVencimiento(formatearVencimiento(e.target.value))}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="cvv">CVV *</label>
                    <input
                      id="cvv"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="123"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      required
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <Link to="/mis-reservas" className="btn">
                  Pagar después
                </Link>
                <button type="submit" className="btn btn-primary" disabled={pagando}>
                  {pagando ? 'Procesando pago...' : `Confirmar pago de ${money(anticipoEstimado)}`}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </>
  );
}