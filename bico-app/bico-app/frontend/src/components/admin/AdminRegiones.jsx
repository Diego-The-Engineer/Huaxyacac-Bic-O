import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints.js';
import QueryState from '../QueryState.jsx';

export default function AdminRegiones() {
  const qc = useQueryClient();
  const [editId, setEditId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const q = useQuery({
    queryKey: ['admin-regiones'],
    queryFn: api.adminRegiones,
  });

  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['admin-regiones'] });
    qc.invalidateQueries({ queryKey: ['sucursales'] });
  };

  const guardarMut = useMutation({
    mutationFn: () =>
      editId
        ? api.adminActualizarRegion(editId, { nombre: nombre.trim() })
        : api.adminCrearRegion({ nombre: nombre.trim() }),
    onSuccess: () => {
      setErrorMsg(null);
      setMensaje(editId ? 'Región actualizada correctamente.' : 'Región creada correctamente.');
      setEditId(null);
      setNombre('');
      refrescar();
    },
    onError: (err) => {
      setMensaje(null);
      setErrorMsg(err?.message || 'No se pudo guardar la región.');
    },
  });

  const eliminarMut = useMutation({
    mutationFn: (id) => api.adminEliminarRegion(id),
    onSuccess: () => {
      setErrorMsg(null);
      setMensaje('Región eliminada.');
      if (editId) {
        setEditId(null);
        setNombre('');
      }
      refrescar();
    },
    onError: (err) => {
      setMensaje(null);
      setErrorMsg(err?.message || 'No se pudo eliminar la región.');
    },
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setErrorMsg('Escribe el nombre de la región.');
      return;
    }
    guardarMut.mutate();
  };

  const iniciarEdicion = (r) => {
    setMensaje(null);
    setErrorMsg(null);
    setEditId(r.id);
    setNombre(r.nombre);
  };

  const cancelar = () => {
    setEditId(null);
    setNombre('');
    setErrorMsg(null);
  };

  const confirmarEliminacion = (r) => {
    if (r.totalSucursales > 0) {
      setErrorMsg(
        `No puedes eliminar "${r.nombre}" porque tiene ${r.totalSucursales} sucursal(es) asignada(s).`
      );
      return;
    }
    if (window.confirm(`¿Eliminar la región "${r.nombre}"?`)) {
      eliminarMut.mutate(r.id);
    }
  };

  return (
    <div className="card">
      <h3>Regiones de Oaxaca</h3>

      {mensaje && <div className="alert alert-ok">{mensaje}</div>}
      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

      <form onSubmit={onSubmit} style={{ marginBottom: '1.5rem' }}>
        <div className="field" style={{ maxWidth: '420px' }}>
          <label htmlFor="region-nombre">Nombre de la región *</label>
          <input
            id="region-nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Valles Centrales, Costa, Sierra Norte..."
            maxLength={100}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primario" disabled={guardarMut.isPending}>
            {guardarMut.isPending
              ? 'Guardando...'
              : editId
              ? 'Actualizar región'
              : 'Agregar región'}
          </button>
          {editId && (
            <button type="button" className="btn btn-borde" onClick={cancelar}>
              Cancelar
            </button>
          )}
        </div>
      </form>

      <QueryState query={q}>
        {(regiones) => (
          <div className="table-wrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Sucursales</th>
                  <th style={{ width: '190px' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {regiones.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td><strong>{r.nombre}</strong></td>
                    <td>{r.totalSucursales}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-borde"
                          style={{ padding: '0.3rem 0.75rem', fontSize: '0.84rem' }}
                          onClick={() => iniciarEdicion(r)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-borde"
                          style={{
                            padding: '0.3rem 0.75rem',
                            fontSize: '0.84rem',
                            borderColor: 'var(--error)',
                            color: 'var(--error)',
                          }}
                          disabled={eliminarMut.isPending || r.totalSucursales > 0}
                          title={
                            r.totalSucursales > 0
                              ? 'Reasigna sus sucursales antes de eliminar'
                              : 'Eliminar región'
                          }
                          onClick={() => confirmarEliminacion(r)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {regiones.length === 0 && (
                  <tr>
                    <td colSpan={4} className="muted center">
                      No hay regiones registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>
    </div>
  );
}