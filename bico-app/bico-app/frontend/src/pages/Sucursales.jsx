import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints.js';
import PageHeader from '../components/PageHeader.jsx';
import QueryState from '../components/QueryState.jsx';
import { resumirHorarios } from '../lib/format.js';

export default function Sucursales() {
  const q = useQuery({ queryKey: ['sucursales'], queryFn: api.sucursales });

  return (
    <>
      <PageHeader titulo="Sucursales" subtitulo="Recoge en una y devuelve en otra: solo avísalo al reservar." />
      <section className="section container">
        <QueryState query={q}>
          {(sucursales) => (
            <div className="grid cards">
              {sucursales.map((s) => (
                <article className="card" key={s.id}>
                  <span className="badge">{s.region}</span>
                  <h3>{s.nombre}</h3>
                  <p className="muted">{s.direccion}, {s.colonia}<br />Tel. {s.telefono}</p>
                  <table className="horario">
                    <tbody>
                      {resumirHorarios(s.horarios).map((h) => (
                        <tr key={h.etiqueta}><td>{h.etiqueta}</td><td>{h.horas}</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <p style={{ marginTop: '1rem' }}>
                    <a className="btn btn-borde" target="_blank" rel="noreferrer"
                      href={`https://www.openstreetmap.org/?mlat=${s.latitud}&mlon=${s.longitud}#map=17/${s.latitud}/${s.longitud}`}>
                      Ver en el mapa
                    </a>
                  </p>
                </article>
              ))}
            </div>
          )}
        </QueryState>
      </section>
    </>
  );
}
