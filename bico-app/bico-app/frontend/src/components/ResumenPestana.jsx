import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import ScrollReveal from './ScrollReveal.jsx';

function IconoPestana({ tipo }) {
  const props = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
    style: { width: '20px', height: '20px', display: 'block', flexShrink: 0 },
  };

  switch (tipo) {
    case 'catalogo':
      return (
        <svg {...props}>
          <circle cx="5.5" cy="17.5" r="3.5" />
          <circle cx="18.5" cy="17.5" r="3.5" />
          <path d="M15 6h5l1.5 5H14l-3-5H7" />
          <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
        </svg>
      );
    case 'sucursales':
      return (
        <svg {...props}>
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );
    case 'politicas':
      return (
        <svg {...props}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="13" y2="17" />
        </svg>
      );
    case 'reservar':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
          <path d="M9 16l2 2 4-4" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
  }
}

const PESTANAS = [
  {
    key: 'catalogo',
    etiqueta: 'Tarifas y flota',
    titulo: 'Catálogo',
    descripcion: 'Tipos de bicicleta, precios por hora o día y depósito en garantía.',
    to: '/catalogo',
    accion: 'Ir a Catálogo',
  },
  {
    key: 'sucursales',
    etiqueta: 'Ubicaciones',
    titulo: 'Sucursales',
    descripcion: 'Direcciones, horarios por día y puntos de recogida o devolución en Oaxaca.',
    to: '/sucursales',
    accion: 'Ver Sucursales',
  },
  {
    key: 'politicas',
    etiqueta: 'Reglas de renta',
    titulo: 'Políticas',
    descripcion: 'Anticipo del 30 %, tolerancias, cancelaciones y temporadas altas.',
    to: '/politicas',
    accion: 'Leer Políticas',
  },
  {
    key: 'reservar',
    etiqueta: 'Cotización en línea',
    titulo: 'Reservar',
    descripcion: 'Elige fechas, horas, tipo de unidad y sucursales con cálculo al instante.',
    to: '/reservar',
    accion: 'Ir a Reservar',
  },
  {
    key: 'mis-reservas',
    etiqueta: 'Seguimiento',
    titulo: 'Mis reservas',
    descripcion: 'Consulta tus folios, comprobantes, pagos y opciones de cancelación.',
    to: '/mis-reservas',
    accion: 'Abrir Mis reservas',
    requiereSesion: true,
  },
];

export default function ResumenPestana() {
  const { user } = useAuth();
  const visibles = PESTANAS.filter((item) => !item.requiereSesion || Boolean(user));

  return (
    <section
      className="section"
      style={{
        background: 'var(--crema)',
        borderTop: '1px solid var(--linea)',
        borderBottom: '1px solid var(--linea)',
      }}
    >
      <div className="container">
        <ScrollReveal className="center" style={{ maxWidth: '640px', margin: '0 auto 1.75rem' }}>
          <p
            className="muted"
            style={{
              textTransform: 'uppercase',
              letterSpacing: '0.14em',
              fontSize: '0.78rem',
              fontWeight: 600,
              margin: '0 0 0.35rem',
            }}
          >
            Lectura rápida · Acceso directo
          </p>
          <h2 style={{ margin: '0 0 0.4rem' }}>Explora cada pestaña</h2>
          <p className="muted" style={{ margin: 0 }}>
            Resumen breve de cada sección para saltar directo a su ruta.
          </p>
        </ScrollReveal>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '1.25rem',
            alignItems: 'stretch',
          }}
        >
          {visibles.map((item, idx) => (
            <ScrollReveal key={item.key} delayMs={idx * 70} style={{ display: 'flex' }}>
              <article
                className="card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  width: '100%',
                  gap: '0.9rem',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      marginBottom: '0.6rem',
                    }}
                  >
                    <span className="badge">{item.etiqueta}</span>
                    <span
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        background: 'var(--agave-100)',
                        color: 'var(--agave-700)',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <IconoPestana tipo={item.key} />
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 0.35rem' }}>{item.titulo}</h3>
                  <p className="muted" style={{ margin: 0, fontSize: '0.94rem' }}>
                    {item.descripcion}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid var(--linea)',
                  }}
                >
                  <Link
                    to={item.to}
                    className="btn btn-borde"
                    style={{ padding: '0.45rem 0.95rem', fontSize: '0.88rem' }}
                  >
                    {item.accion} →
                  </Link>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}