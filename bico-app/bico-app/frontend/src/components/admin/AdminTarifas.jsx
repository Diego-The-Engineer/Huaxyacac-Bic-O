import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QueryState from '../QueryState.jsx';
import Pagination from './Pagination.jsx';
import { api } from '../../api/endpoints.js';
import { fechaCorta, money } from '../../lib/format.js';

export default function AdminTarifas({ tipos = [] }) {
  const qc = useQueryClient();
  const tarifasQuery = useQuery({ queryKey: ['admin-tarifas'], queryFn: api.adminTarifas });

  const hoy = new Date().toISOString().slice(0, 10);
  const [idTipoBicicleta, setIdTipoBicicleta] = useState('');
  const [precioHora, setPrecioHora] = useState('');
  const [precioDia, setPrecioDia] = useState('');
  const [vigenteDesde, setVigenteDesde] = useState(hoy);
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const cambiarMutation = useMutation({
    mutationFn: api.adminCambiarTarifa,
    onSuccess: (res) => {
      setAlerta({
        tipo: 'ok',
        texto: `${res?.message || 'Tarifa actualizada.'} (ID tarifa #${res?.idTarifa})`,
      });
      setPrecioHora('');
      setPrecioDia('');
      setPage(1);
      qc.invalidateQueries({ queryKey: ['admin-tarifas'] });
      qc.invalidateQueries({ queryKey: ['tipos'] });
    },
    onError: (err) => setAlerta({ tipo: 'error', texto: err?.message || 'No se pudo actualizar la tarifa.' }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setAlerta({ tipo: '', texto: '' });
    cambiarMutation.mutate({
      idTipoBicicleta: Number(idTipoBicicleta),
      precioHora: Number(precioHora),
      precioDia: Number(precioDia),
      vigenteDesde,
    });
  };

  return (
    <div>
      {alerta.texto && (
        <div
          role="alert"
          style={{
            backgroundColor: alerta.tipo === 'ok' ? '#eef7f5' : '#fdecea',
            color: alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922',
            border: `1px solid ${alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922'}`,
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            fontWeight: 500,
          }}
        >
          {alerta.texto}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginTop: 0 }}>Cambiar tarifa (RN-17 · <code>sp_cambiar_tarifa</code>)</h3>
        <p style={{ fontSize: '0.92rem', opacity: 0.85, marginTop: '-0.3rem', marginBottom: '1.15rem' }}>
          Cierra la vigencia de la tarifa anterior y abre una nueva sin alterar el monto de reservas pasadas.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
            gap: '1.15rem 1.25rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <label>Tipo de bicicleta *</label>
            <select value={idTipoBicicleta} onChange={(e) => setIdTipoBicicleta(e.target.value)} required>
              <option value="">Selecciona...</option>
              {tipos.map((t) => (
                <option key={t.idTipoBicicleta} value={t.idTipoBicicleta}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Nuevo precio por hora (MXN) *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={precioHora}
              onChange={(e) => setPrecioHora(e.target.value)}
              required
            />
          </div>
          <div>
            <label>Nuevo precio por día (MXN) *</label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={precioDia}
              onChange={(e) => setPrecioDia(e.target.value)}
              required
            />
          </div>
          <div>
            <label>Vigente desde *</label>
            <input type="date" value={vigenteDesde} onChange={(e) => setVigenteDesde(e.target.value)} required />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={cambiarMutation.isPending}>
            {cambiarMutation.isPending ? 'Aplicando...' : 'Aplicar nueva tarifa'}
          </button>
        </div>
      </form>

      <div className="card">
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Historial de vigencias de tarifas</h3>
        <QueryState query={tarifasQuery} emptyText="No hay tarifas registradas.">
          {(tarifas) => {
            const lista = tarifas || [];
            const totalPages = Math.max(1, Math.ceil(lista.length / pageSize));
            const safePage = Math.min(page, totalPages);
            const paginadas = lista.slice((safePage - 1) * pageSize, safePage * pageSize);

            return (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Tipo de bicicleta</th>
                        <th>Precio / hora</th>
                        <th>Precio / día</th>
                        <th>Vigente desde</th>
                        <th>Vigente hasta</th>
                        <th>Estatus</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginadas.map((t) => (
                        <tr key={t.idTarifa}>
                          <td>#{t.idTarifa}</td>
                          <td>
                            <strong>{t.tipoNombre}</strong>
                          </td>
                          <td>{money(t.precioHora)}</td>
                          <td>{money(t.precioDia)}</td>
                          <td>{fechaCorta(t.vigenteDesde)}</td>
                          <td>{t.vigenteHasta ? fechaCorta(t.vigenteHasta) : 'Actual'}</td>
                          <td>
                            <span
                              className="badge"
                              style={{
                                backgroundColor: t.vigenteActual ? '#1f5c54' : '#8c7f70',
                                color: '#fff',
                              }}
                            >
                              {t.vigenteActual ? 'VIGENTE' : 'HISTÓRICA'}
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
                  onPageChange={setPage}
                  onPageSizeChange={(n) => {
                    setPageSize(n);
                    setPage(1);
                  }}
                />
              </>
            );
          }}
        </QueryState>
      </div>
    </div>
  );
}