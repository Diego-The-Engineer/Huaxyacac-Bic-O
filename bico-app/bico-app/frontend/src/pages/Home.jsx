import { Link } from 'react-router-dom';
import HeroArt from '../components/HeroArt.jsx';
import ScrollReveal from '../components/ScrollReveal.jsx';
import ResumenPestana from '../components/ResumenPestana.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import '../styles/scrollReveal.css';

function IconoPilar({ tipo }) {
  const props = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (tipo) {
    case 'check':
      return (
        <svg {...props}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    case 'gear':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'money':
      return (
        <svg {...props}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      );
  }
}

const PILARES = [
  {
    key: 'check',
    titulo: 'Reserva sin empalmes',
    texto: 'Cada bicicleta se asigna a un solo horario: se acabó prometerla a dos personas.',
  },
  {
    key: 'gear',
    titulo: 'Revisada en cada entrega',
    texto: 'Frenos, llantas, cadena y más se inspeccionan antes y después de cada renta.',
  },
  {
    key: 'money',
    titulo: 'Precios claros',
    texto: 'Tarifa por hora o por día, con cotización desglosada antes de confirmar.',
  },
  {
    key: 'raices',
    titulo: 'Apoyo a negocios de raíz',
    texto: 'Impulsamos comercios y proyectos locales conectando rutas y visitantes en Oaxaca.',
  },
];

export default function Home() {
  const auth = useAuth();
  const sesion = auth?.user || auth?.usuario || null;
  const rol = (sesion?.rol || '').toUpperCase();
  const esStaff = rol.includes('ADMIN') || rol.includes('EMPLEADO');

  return (
    <>
      <section className="hero">
        <div className="inner container">
          <div>
            <p className="kicker">Oaxaca de Juárez · Renta de bicicletas</p>
            <h1>Recorre Oaxaca sobre dos ruedas</h1>
            <p className="lead">
              Del Centro Histórico a Jalatlaco y El Llano, reserva en línea tu bicicleta urbana, de montaña, eléctrica,
              tándem o infantil, y recógela en la sucursal que más te convenga.
            </p>
            <div className="acciones">
              <Link to="/reservar" className="btn btn-primario">
                Reservar bicicleta
              </Link>
              <Link to="/catalogo" className="btn btn-borde">
                Ver catálogo y tarifas
              </Link>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <section className="section container">
        <ScrollReveal>
          <h2 className="center">Pensado para quien visita y para quien vive Oaxaca</h2>
        </ScrollReveal>

        <div className="grid pilares-4">
          {PILARES.map((p, idx) => (
            <ScrollReveal key={p.key} delayMs={idx * 80} className="feature">
              <div className="icono">
                <IconoPilar tipo={p.key} />
              </div>
              <h3>{p.titulo}</h3>
              <p className="muted" style={{ margin: 0 }}>{p.texto}</p>
            </ScrollReveal>
          ))}
        </div>
      </section>

      <ResumenPestana />

      <section className="section container">
        <ScrollReveal>
          <h2 className="center">Cómo funciona</h2>
        </ScrollReveal>

        <ol className="pasos" style={{ marginTop: '1.25rem' }}>
          <ScrollReveal as="li" delayMs={0}>
            <strong>Elige.</strong> Fecha, hora, tipo de bicicleta y sucursal de recogida y devolución.
          </ScrollReveal>
          <ScrollReveal as="li" delayMs={90}>
            <strong>Confirma.</strong> Paga el anticipo del 30 % (simulado) y descarga tu comprobante con folio.
          </ScrollReveal>
          <ScrollReveal as="li" delayMs={180}>
            <strong>Rueda.</strong> Recoge, recorre la ciudad y devuélvela en la sucursal que indicaste.
          </ScrollReveal>
        </ol>
      </section>

      <ScrollReveal as="section" className="banda">
        <div className="container">
          <h2>Movilidad · Raíz · Cultura</h2>
          <p>Conoce Oaxaca a ritmo de pedal.</p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '0.8rem',
              flexWrap: 'wrap',
              marginTop: '1rem',
            }}
          >
            {!sesion ? (
              <Link to="/registro" className="btn btn-ocre">
                Crear mi cuenta
              </Link>
            ) : esStaff ? (
              <Link to="/mostrador" className="btn btn-ocre">
                Checar reservas
              </Link>
            ) : (
              <>
                <Link to="/mis-reservas" className="btn btn-ocre">
                  Revisar mis reservas
                </Link>
                <Link
                  to="/perfil"
                  className="btn btn-borde"
                  style={{ color: 'var(--crema)', borderColor: 'var(--crema)' }}
                >
                  Ver perfil
                </Link>
              </>
            )}
          </div>
        </div>
      </ScrollReveal>
    </>
  );
}