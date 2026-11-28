import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QueryState from '../QueryState.jsx';
import Pagination from './Pagination.jsx';
import { api } from '../../api/endpoints.js';

export default function AdminUsuarios({ sucursales = [] }) {
  const qc = useQueryClient();
  const usuariosQuery = useQuery({ queryKey: ['admin-usuarios'], queryFn: api.adminUsuarios });

  const [filtroRol, setFiltroRol] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });
  const [form, setForm] = useState({
    nombres: '',
    apellidos: '',
    correo: '',
    telefono: '',
    password: '',
    idSucursal: '',
  });

  const crearEmpleadoMut = useMutation({
    mutationFn: api.adminCrearEmpleado,
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Empleado registrado.' });
      setForm({ nombres: '', apellidos: '', correo: '', telefono: '', password: '', idSucursal: '' });
      setPage(1);
      qc.invalidateQueries({ queryKey: ['admin-usuarios'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo dar de alta al empleado.' }),
  });

  const estadoMut = useMutation({
    mutationFn: ({ id, estadoCuenta }) => api.adminCambiarEstadoUsuario(id, { estadoCuenta }),
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Estado actualizado.' });
      qc.invalidateQueries({ queryKey: ['admin-usuarios'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo actualizar la cuenta.' }),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setAlerta({ tipo: '', texto: '' });
    crearEmpleadoMut.mutate({
      nombres: form.nombres.trim(),
      apellidos: form.apellidos.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono.trim(),
      password: form.password,
      idSucursal: Number(form.idSucursal),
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
        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Alta de nuevo empleado</h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1.15rem 1.25rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <label>Nombre(s) *</label>
            <input
              type="text"
              value={form.nombres}
              onChange={(e) => setForm({ ...form, nombres: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Apellidos *</label>
            <input
              type="text"
              value={form.apellidos}
              onChange={(e) => setForm({ ...form, apellidos: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Correo institucional *</label>
            <input
              type="email"
              placeholder="empleado21@bicioax.mx"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Teléfono *</label>
            <input
              type="tel"
              value={form.telefono}
              onChange={(e) => setForm({ ...form, telefono: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Contraseña inicial (mín. 8) *</label>
            <input
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Sucursal asignada *</label>
            <select
              value={form.idSucursal}
              onChange={(e) => setForm({ ...form, idSucursal: e.target.value })}
              required
            >
              <option value="">Selecciona...</option>
              {sucursales.map((s) => (
                <option key={s.idSucursal} value={s.idSucursal}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={crearEmpleadoMut.isPending}>
            {crearEmpleadoMut.isPending ? 'Registrando...' : 'Dar de alta empleado'}
          </button>
        </div>
      </form>
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.85rem',
            marginBottom: '1.25rem',
          }}
        >
          <h3 style={{ margin: 0 }}>Cuentas registradas</h3>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              placeholder="Buscar nombre o correo..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPage(1);
              }}
              style={{ width: '210px' }}
            />

            {['TODOS', 'ADMIN', 'EMPLEADO', 'CLIENTE'].map((r) => (
              <button
                key={r}
                type="button"
                className={filtroRol === r ? 'btn btn-primary' : 'btn'}
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.86rem' }}
                onClick={() => {
                  setFiltroRol(r);
                  setPage(1);
                }}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <QueryState query={usuariosQuery} emptyText="No hay usuarios registrados.">
          {(usuarios) => {
            const q = busqueda.trim().toLowerCase();
            const filtrados = (usuarios || []).filter((u) => {
              if (filtroRol !== 'TODOS' && !u.rol?.toUpperCase().includes(filtroRol)) return false;
              if (!q) return true;
              return (
                `${u.nombres} ${u.apellidos}`.toLowerCase().includes(q) ||
                u.correo.toLowerCase().includes(q) ||
                (u.sucursalNombre || '').toLowerCase().includes(q)
              );
            });

            const totalPages = Math.max(1, Math.ceil(filtrados.length / pageSize));
            const safePage = Math.min(page, totalPages);
            const paginados = filtrados.slice((safePage - 1) * pageSize, safePage * pageSize);

            return (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nombre</th>
                        <th>Correo / Teléfono</th>
                        <th>Rol</th>
                        <th>Sucursal</th>
                        <th>Estado</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginados.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '1.5rem', opacity: 0.75 }}>
                            No hay cuentas que coincidan con la búsqueda.
                          </td>
                        </tr>
                      ) : (
                        paginados.map((u) => {
                          const activa = u.estadoCuenta === 'ACTIVA';
                          return (
                            <tr key={u.idUsuario}>
                              <td>#{u.idUsuario}</td>
                              <td><strong>{u.nombres} {u.apellidos}</strong></td>
                              <td>
                                {u.correo}
                                <div style={{ fontSize: '0.82rem', opacity: 0.75 }}>{u.telefono}</div>
                              </td>
                              <td><span className="badge">{u.rol}</span></td>
                              <td>{u.sucursalNombre || '—'}</td>
                              <td>
                                <span
                                  className="badge"
                                  style={{
                                    backgroundColor: activa ? '#1f5c54' : '#6e1922',
                                    color: '#fff',
                                  }}
                                >
                                  {u.estadoCuenta}
                                </span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="btn"
                                  style={{ padding: '0.35rem 0.75rem', fontSize: '0.86rem' }}
                                  disabled={estadoMut.isPending}
                                  onClick={() =>
                                    estadoMut.mutate({
                                      id: u.idUsuario,
                                      estadoCuenta: activa ? 'BLOQUEADA' : 'ACTIVA',
                                    })
                                  }
                                >
                                  {activa ? 'Bloquear' : 'Activar'}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  totalItems={filtrados.length}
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