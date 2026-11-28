import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api/endpoints.js';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import { money } from '../lib/format.js';

const FOTO_POR_TIPO = {
  URBANA: '/bicicletas/urbana.jpg',
  MONTANA: '/bicicletas/montana.jpg',
  RUTA: '/bicicletas/ruta.jpg',
  ELECTRICA: '/bicicletas/electrica.jpg',
  TANDEM: '/bicicletas/tandem.jpg',
  INFANTIL: '/bicicletas/infantil.jpg',
};

function resolverFotoTipo(tipo) {
  if (tipo.fotografia && tipo.fotografia.trim()) {
    return tipo.fotografia.trim();
  }
  const clave = (tipo.nombre || '')
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return FOTO_POR_TIPO[clave] || '';
}

export default function Catalogo() {
  const q = useQuery({ queryKey: ['tipos'], queryFn: api.tipos });

  return (
    <>
      <PageHeader
        titulo="Catálogo de bicicletas"
        subtitulo="Tarifas vigentes y depósito en garantía por tipo de bicicleta."
      />
      <section className="section container">
        <QueryState query={q}>
          {(tipos) => (
            <div className="grid cards">
              {tipos.map((t) => {
                const fotoSrc = resolverFotoTipo(t);
                return (
                  <article className="card" key={t.id}>
                    {fotoSrc && (
                      <div
                        style={{
                          width: '100%',
                          height: '180px',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          marginBottom: '0.9rem',
                          backgroundColor: '#faf6f0',
                          border: '1px solid #e6dac8',
                        }}
                      >
                        <img
                          src={fotoSrc}
                          alt={`Bicicleta ${t.nombre}`}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      </div>
                    )}

                    {t.esElectrica && <span className="badge electrica">Eléctrica</span>}
                    <h3>{t.nombre}</h3>
                    <p className="muted">{t.descripcion}</p>
                    <p className="precio">
                      {money(t.precioHora)} <small>por hora</small>
                    </p>
                    <p className="precio">
                      {money(t.precioDia)} <small>por día</small>
                    </p>
                    <dl>
                      <dt>Depósito</dt>
                      <dd>{money(t.depositoGarantia)}</dd>
                      {t.edadRecomendada != null && (
                        <>
                          <dt>Edad</dt>
                          <dd>desde {t.edadRecomendada} años</dd>
                        </>
                      )}
                      {t.estaturaRecomendadaCm != null && (
                        <>
                          <dt>Estatura</dt>
                          <dd>desde {t.estaturaRecomendadaCm} cm</dd>
                        </>
                      )}
                    </dl>
                    <p style={{ marginTop: '1rem' }}>
                      <Link to={`/reservar?tipo=${t.id}`} className="btn btn-secundario">
                        Reservar
                      </Link>
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </QueryState>
        <p className="muted" style={{ marginTop: '1.5rem' }}>
          En temporada alta (Guelaguetza, Día de Muertos, vacaciones) se aplica un incremento sobre la tarifa base.
          Consulta las <Link to="/politicas">políticas de renta</Link>.
        </p>
      </section>
    </>
  );
}