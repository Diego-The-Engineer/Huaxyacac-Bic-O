import { useQuery } from '@tanstack/react-query';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import { api } from '../api/endpoints.js';
import { fechaCorta } from '../lib/format.js';

const GRUPOS_RN = [
  {
    titulo: '1. Requisitos, disponibilidad y horarios',
    rango: 'RN-01 · RN-05',
    reglas: [
      {
        codigo: 'RN-01',
        nombre: 'Titular mayor de edad y cuenta activa',
        descripcion:
          'Para crear una reserva debes ser mayor de 18 años y contar con una cuenta activa en el portal. Al recoger tu unidad se valida tu identificación oficial y contacto de emergencia.',
      },
      {
        codigo: 'RN-02',
        nombre: 'Sin empalmes de horario',
        descripcion:
          'Una misma bicicleta no puede asignarse a dos reservas cuyos horarios se traslapen mientras exista una reserva en estado Pendiente de pago, Confirmada o En curso.',
      },
      {
        codigo: 'RN-03',
        nombre: 'Disponibilidad real de la flotilla',
        descripcion:
          'Solo se pueden reservar bicicletas en estado Disponible (o Reservada para otra fecha que no se empalme). Nunca se rentan unidades En mantenimiento, Fuera de servicio ni Dadas de baja.',
      },
      {
        codigo: 'RN-04',
        nombre: 'Duración y anticipación de la renta',
        descripcion:
          'La duración mínima de renta es de 1 hora y la máxima de 7 días (168 horas). Puedes reservar con hasta 60 días de anticipación.',
      },
      {
        codigo: 'RN-05',
        nombre: 'Horarios de atención por sucursal',
        descripcion:
          'Tanto la fecha y hora de recogida como la de devolución deben programarse dentro del horario vigente de apertura y cierre de la sucursal correspondiente.',
      },
    ],
  },
  {
    titulo: '2. Tarifas, temporadas y precios históricos',
    rango: 'RN-06 · RN-07 · RN-17',
    reglas: [
      {
        codigo: 'RN-06',
        nombre: 'Cálculo justo por día y por hora',
        descripcion:
          'Se cobran bloques completos de 24 horas a tarifa por día. Las horas restantes se cobran a tarifa por hora (toda fracción mayor a 15 minutos cuenta como hora completa). Si el importe de las horas restantes supera la tarifa diaria, se cobra automáticamente un día completo en su lugar.',
      },
      {
        codigo: 'RN-07',
        nombre: 'Incremento en temporada alta',
        descripcion:
          'Si la fecha de inicio de tu reserva cae dentro de una temporada alta (como Guelaguetza o Día de Muertos), se aplica el porcentaje de incremento de esa temporada sobre las tarifas vigentes.',
      },
      {
        codigo: 'RN-17',
        nombre: 'Conservación del historial de tarifas',
        descripcion:
          'Las tarifas y los precios aplicados nunca se borran ni se sobrescriben: cualquier renta histórica conserva exactamente el precio con el que se cotizó y cobró.',
      },
    ],
  },
  {
    titulo: '3. Pagos, anticipo y depósito en garantía',
    rango: 'RN-08 · RN-09',
    reglas: [
      {
        codigo: 'RN-08',
        nombre: 'Anticipo del 30 % y saldo al recoger',
        descripcion:
          'Para confirmar una reserva se cubre un anticipo del 30 % del total estimado. El 70 % restante (saldo de renta) se liquida en mostrador al momento de recoger la bicicleta.',
      },
      {
        codigo: 'RN-09',
        nombre: 'Depósito en garantía reembolsable',
        descripcion:
          'Al recoger las bicicletas se cobra un depósito en garantía según su categoría (Urbana, Montaña, Ruta, Eléctrica, Tándem o Infantil). Se devuelve al finalizar la renta, descontando únicamente recargos por retraso o cargos por daño si aplican.',
      },
    ],
  },
  {
    titulo: '4. Cancelaciones, no presentación y retrasos',
    rango: 'RN-10 · RN-12',
    reglas: [
      {
        codigo: 'RN-10',
        nombre: 'Política de cancelación',
        descripcion:
          'Si cancelas con 24 horas o más de anticipación respecto a la hora de inicio, se reembolsa el 100 % del anticipo. Si cancelas con menos de 24 horas, se retiene el 50 % del anticipo.',
      },
      {
        codigo: 'RN-11',
        nombre: 'Tolerancia de recogida (No presentada)',
        descripcion:
          'Si no te presentas a recoger tus bicicletas 60 minutos después de la hora programada de inicio, la reserva pasa automáticamente a estado No presentada, se retiene el 100 % del anticipo y las unidades vuelven a estar disponibles.',
      },
      {
        codigo: 'RN-12',
        nombre: 'Recargo por retraso en devolución',
        descripcion:
          'Cuentas con 15 minutos de tolerancia al devolver. Pasado ese margen, cada hora o fracción de retraso se cobra a la tarifa por hora vigente más un 50 % de recargo adicional.',
      },
    ],
  },
  {
    titulo: '5. Seguridad, mantenimiento y devolución entre sucursales',
    rango: 'RN-13 · RN-16',
    reglas: [
      {
        codigo: 'RN-13',
        nombre: 'Revisión obligatoria en entrega y devolución',
        descripcion:
          'Toda bicicleta pasa por un checklist de inspección antes de cambiar a estado En renta y nuevamente al devolverse antes de volver a estar Disponible.',
      },
      {
        codigo: 'RN-14',
        nombre: 'Envío automático a taller por fallas',
        descripcion:
          'Si en cualquier revisión al menos un punto de inspección resulta con Falla, la bicicleta pasa automáticamente a estado En mantenimiento y no puede volver a rentarse hasta cerrar su orden de taller.',
      },
      {
        codigo: 'RN-15',
        nombre: 'Mantenimiento preventivo periódico',
        descripcion:
          'Aunque una bicicleta no se haya rentado, toda unidad que acumule más de 15 días sin revisión periódica genera una alerta en el panel administrativo para su inspección preventiva.',
      },
      {
        codigo: 'RN-16',
        nombre: 'Actualización de sucursal al devolver',
        descripcion:
          'Si eliges devolver tu bicicleta en una sucursal distinta a la de recogida, al cerrar la devolución el sistema actualiza automáticamente la ubicación actual de la unidad a la sucursal donde fue entregada.',
      },
    ],
  },
];

export default function Politicas() {
  const temporadasQuery = useQuery({
    queryKey: ['temporadas'],
    queryFn: api.temporadas,
  });

  return (
    <>
      <PageHeader
        titulo="Políticas de renta y reglas de negocio"
        subtitulo="Condiciones transparentes de reserva, tarifas, depósitos, revisiones y temporadas de Huaxyacac Bic-O."
      />

      <div className="container" style={{ maxWidth: '1040px', margin: '0 auto 3rem' }}>
        <div className="alert-info" style={{ marginBottom: '1.75rem' }}>
          Todas las reglas de negocio (<strong>RN-01 a RN-17</strong>) se aplican de forma uniforme tanto en el portal
          web como en nuestra base de datos para garantizar disponibilidad real, seguridad mecánica y cobros claros.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
          {GRUPOS_RN.map((grupo) => (
            <section className="card" key={grupo.titulo}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  flexWrap: 'wrap',
                  marginBottom: '1rem',
                  paddingBottom: '0.65rem',
                  borderBottom: '1px solid var(--linea, #e6dac8)',
                }}
              >
                <h3 style={{ margin: 0 }}>{grupo.titulo}</h3>
                <span className="badge">{grupo.rango}</span>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                  gap: '1rem',
                }}
              >
                {grupo.reglas.map((rn) => (
                  <article
                    key={rn.codigo}
                    style={{
                      background: 'var(--crema-50, #faf5ea)',
                      border: '1px solid var(--linea, #e6dac8)',
                      borderLeft: '4px solid var(--ocre, #e0901a)',
                      borderRadius: '10px',
                      padding: '0.95rem 1.05rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.55rem',
                        flexWrap: 'wrap',
                        marginBottom: '0.45rem',
                      }}
                    >
                      <span
                        className="badge"
                        style={{
                          background: 'var(--vino, #6e1922)',
                          color: '#fff',
                          fontWeight: 700,
                        }}
                      >
                        {rn.codigo}
                      </span>
                      <strong style={{ fontSize: '0.96rem', color: 'var(--vino-900, #4a1016)' }}>
                        {rn.nombre}
                      </strong>
                    </div>
                    <p
                      className="muted"
                      style={{
                        margin: 0,
                        fontSize: '0.91rem',
                        lineHeight: 1.5,
                      }}
                    >
                      {rn.descripcion}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Calendario de temporadas próximas (RN-07) */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '0.35rem',
            }}
          >
            <h3 style={{ margin: 0 }}>Temporadas especiales registradas</h3>
            <span className="badge">RN-07</span>
          </div>
          <p style={{ fontSize: '0.92rem', opacity: 0.85, marginTop: '0.25rem' }}>
            Fuera de estas fechas aplica la tarifa regular sin recargo adicional.
          </p>

          <QueryState query={temporadasQuery} emptyText="No hay temporadas especiales registradas por el momento.">
            {(temporadas) => (
              <div style={{ overflowX: 'auto' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Temporada</th>
                      <th>Inicio</th>
                      <th>Fin</th>
                      <th>Incremento sobre tarifa base</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(temporadas || []).map((t, idx) => {
                      const inicio = t.fechaInicio ?? t.inicio;
                      const fin = t.fechaFin ?? t.fin;
                      const pct = t.porcentajeIncremento ?? t.incrementoPct ?? t.recargoPct ?? 0;

                      return (
                        <tr key={t.id ?? t.idTemporada ?? idx}>
                          <td>
                            <strong>{t.nombre}</strong>
                          </td>
                          <td>{inicio ? fechaCorta(inicio) : '—'}</td>
                          <td>{fin ? fechaCorta(fin) : '—'}</td>
                          <td>
                            <span className="badge">+{Number(pct)}%</span>
                          </td>
                        </tr>
                      );
                    })}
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