import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QueryState from '../QueryState.jsx';
import Pagination from './Pagination.jsx';
import { api } from '../../api/endpoints.js';
import { money } from '../../lib/format.js';

const FORM_INICIAL = {
  codigoInterno: '',
  numeroSerie: '',
  idTipoBicicleta: '',
  idSucursalActual: '',
  marca: '',
  modelo: '',
  rodada: '29',
  tallaCuadro: 'M',
  color: '',
  anio: '2026',
  fechaAdquisicion: '2026-01-15',
  costoAdquisicion: '',
  fotografia: '',
  autonomiaKm: '',
  capacidadBateriaWh: '',
};

function comprimirImagenArchivo(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const escala = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * escala);
        const height = Math.round(img.height * escala);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen en el navegador.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo del dispositivo.'));
    reader.readAsDataURL(file);
  });
}

export default function AdminBicicletas({ tipos = [], sucursales = [], estados = [] }) {
  const qc = useQueryClient();
  const bicisQuery = useQuery({ queryKey: ['admin-bicicletas'], queryFn: api.adminBicicletas });

  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [modoFoto, setModoFoto] = useState('url'); // 'url' | 'archivo'
  const [biciEstadoModal, setBiciEstadoModal] = useState(null);
  const [estadoNuevo, setEstadoNuevo] = useState('');
  const [motivoEstado, setMotivoEstado] = useState('');
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  // Filtros y paginación
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const tipoSeleccionado = tipos.find((t) => String(t.idTipoBicicleta) === String(form.idTipoBicicleta));
  const esElectrica = Boolean(tipoSeleccionado?.esElectrica);

  const guardarMutation = useMutation({
    mutationFn: (payload) =>
      editandoId ? api.adminActualizarBicicleta(editandoId, payload) : api.adminCrearBicicleta(payload),
    onSuccess: (res) => {
      setAlerta({ tipo: 'ok', texto: res?.message || 'Bicicleta guardada.' });
      setEditandoId(null);
      setForm(FORM_INICIAL);
      setModoFoto('url');
      qc.invalidateQueries({ queryKey: ['admin-bicicletas'] });
      qc.invalidateQueries({ queryKey: ['tipos'] });
    },
    onError: (err) => setAlerta({ tipo: 'error', texto: err?.message || 'Error al guardar la bicicleta.' }),
  });

  const estadoMutation = useMutation({
    mutationFn: ({ id, body }) => api.adminCambiarEstadoBici(id, body),
    onSuccess: (res) => {
      setAlerta({ tipo: 'ok', texto: res?.message || 'Estado actualizado.' });
      setBiciEstadoModal(null);
      setMotivoEstado('');
      qc.invalidateQueries({ queryKey: ['admin-bicicletas'] });
    },
    onError: (err) => setAlerta({ tipo: 'error', texto: err?.message || 'No se pudo cambiar el estado.' }),
  });

  const handleArchivoFoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAlerta({ tipo: '', texto: '' });
    try {
      const dataUrl = await comprimirImagenArchivo(file);
      setForm((prev) => ({ ...prev, fotografia: dataUrl }));
    } catch (err) {
      setAlerta({ tipo: 'error', texto: err?.message || 'Error al procesar la imagen.' });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setAlerta({ tipo: '', texto: '' });
    guardarMutation.mutate({
      codigoInterno: form.codigoInterno.trim().toUpperCase(),
      numeroSerie: form.numeroSerie.trim().toUpperCase(),
      idTipoBicicleta: Number(form.idTipoBicicleta),
      idSucursalActual: Number(form.idSucursalActual),
      marca: form.marca.trim(),
      modelo: form.modelo.trim(),
      rodada: form.rodada.trim(),
      tallaCuadro: form.tallaCuadro.trim(),
      color: form.color.trim(),
      anio: Number(form.anio),
      fechaAdquisicion: form.fechaAdquisicion,
      costoAdquisicion: Number(form.costoAdquisicion),
      fotografia: form.fotografia.trim() || null,
      autonomiaKm: esElectrica ? Number(form.autonomiaKm) : null,
      capacidadBateriaWh: esElectrica ? Number(form.capacidadBateriaWh) : null,
    });
  };

  const iniciarEdicion = (b) => {
    setEditandoId(b.idBicicleta);
    setAlerta({ tipo: '', texto: '' });
    const fotoActual = b.fotografia || '';
    setModoFoto(fotoActual.startsWith('data:image/') ? 'archivo' : 'url');
    setForm({
      codigoInterno: b.codigoInterno,
      numeroSerie: b.numeroSerie,
      idTipoBicicleta: String(b.idTipoBicicleta),
      idSucursalActual: String(b.idSucursalActual),
      marca: b.marca,
      modelo: b.modelo,
      rodada: b.rodada,
      tallaCuadro: b.tallaCuadro,
      color: b.color,
      anio: String(b.anio),
      fechaAdquisicion: b.fechaAdquisicion,
      costoAdquisicion: String(b.costoAdquisicion),
      fotografia: fotoActual,
      autonomiaKm: b.autonomiaKm ? String(b.autonomiaKm) : '',
      capacidadBateriaWh: b.capacidadBateriaWh ? String(b.capacidadBateriaWh) : '',
    });
  };

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))',
    gap: '1.15rem 1.25rem',
    marginBottom: '1.25rem',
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

      {/* Formulario Alta / Edición */}
      <form onSubmit={handleSubmit} className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ margin: 0 }}>{editandoId ? `Editar bicicleta #${editandoId}` : 'Registrar nueva bicicleta'}</h3>
          {editandoId && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setEditandoId(null);
                setForm(FORM_INICIAL);
                setModoFoto('url');
              }}
            >
              Cancelar edición
            </button>
          )}
        </div>

        <div style={gridStyle}>
          <div>
            <label>Código interno (AAA-000) *</label>
            <input
              type="text"
              placeholder="URB-025"
              value={form.codigoInterno}
              onChange={(e) => setForm({ ...form, codigoInterno: e.target.value.toUpperCase() })}
              required
            />
          </div>
          <div>
            <label>Número de serie *</label>
            <input
              type="text"
              value={form.numeroSerie}
              onChange={(e) => setForm({ ...form, numeroSerie: e.target.value.toUpperCase() })}
              required
            />
          </div>
          <div>
            <label>Categoría / Tipo *</label>
            <select
              value={form.idTipoBicicleta}
              onChange={(e) => setForm({ ...form, idTipoBicicleta: e.target.value })}
              required
            >
              <option value="">Selecciona...</option>
              {tipos.map((t) => (
                <option key={t.idTipoBicicleta} value={t.idTipoBicicleta}>
                  {t.nombre} {t.esElectrica ? '(Eléctrica)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Sucursal actual *</label>
            <select
              value={form.idSucursalActual}
              onChange={(e) => setForm({ ...form, idSucursalActual: e.target.value })}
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
          <div>
            <label>Marca *</label>
            <input type="text" value={form.marca} onChange={(e) => setForm({ ...form, marca: e.target.value })} required />
          </div>
          <div>
            <label>Modelo *</label>
            <input type="text" value={form.modelo} onChange={(e) => setForm({ ...form, modelo: e.target.value })} required />
          </div>
          <div>
            <label>Rodada *</label>
            <input type="text" value={form.rodada} onChange={(e) => setForm({ ...form, rodada: e.target.value })} required />
          </div>
          <div>
            <label>Talla cuadro *</label>
            <input
              type="text"
              value={form.tallaCuadro}
              onChange={(e) => setForm({ ...form, tallaCuadro: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Color *</label>
            <input type="text" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} required />
          </div>
          <div>
            <label>Año *</label>
            <input
              type="number"
              min="1990"
              max="2100"
              value={form.anio}
              onChange={(e) => setForm({ ...form, anio: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Fecha adquisición *</label>
            <input
              type="date"
              value={form.fechaAdquisicion}
              onChange={(e) => setForm({ ...form, fechaAdquisicion: e.target.value })}
              required
            />
          </div>
          <div>
            <label>Costo adquisición (MXN) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.costoAdquisicion}
              onChange={(e) => setForm({ ...form, costoAdquisicion: e.target.value })}
              required
            />
          </div>
        </div>

        {/* Fotografía: URL o Archivo desde dispositivo */}
        <div
          style={{
            backgroundColor: '#faf6f0',
            border: '1px solid #d6c7b2',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '0.75rem',
            }}
          >
            <strong>Fotografía de la bicicleta</strong>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className={modoFoto === 'url' ? 'btn btn-primary' : 'btn'}
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.85rem' }}
                onClick={() => setModoFoto('url')}
              >
                Pegar URL / ruta
              </button>
              <button
                type="button"
                className={modoFoto === 'archivo' ? 'btn btn-primary' : 'btn'}
                style={{ padding: '0.3rem 0.7rem', fontSize: '0.85rem' }}
                onClick={() => setModoFoto('archivo')}
              >
                Subir desde dispositivo
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '240px' }}>
              {modoFoto === 'url' ? (
                <>
                  <label>URL o ruta local de imagen</label>
                  <input
                    type="text"
                    placeholder="https://... o /bicicletas/urbana.jpg"
                    value={form.fotografia.startsWith('data:image/') ? '' : form.fotografia}
                    onChange={(e) => setForm({ ...form, fotografia: e.target.value })}
                  />
                </>
              ) : (
                <>
                  <label>Seleccionar foto desde el dispositivo</label>
                  <input type="file" accept="image/*" onChange={handleArchivoFoto} />
                </>
              )}
            </div>

            {form.fotografia && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <img
                  src={form.fotografia}
                  alt="Vista previa"
                  style={{
                    width: '76px',
                    height: '54px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    border: '1px solid #cbb99f',
                  }}
                />
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '0.3rem 0.65rem', fontSize: '0.82rem' }}
                  onClick={() => setForm({ ...form, fotografia: '' })}
                >
                  Quitar
                </button>
              </div>
            )}
          </div>
        </div>

        {esElectrica && (
          <div
            style={{
              backgroundColor: '#eef7f5',
              border: '1px solid #1f5c54',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '1.25rem',
            }}
          >
            <strong style={{ display: 'block', marginBottom: '0.65rem', color: '#1f5c54' }}>
              Especificaciones de batería (Bicicleta Eléctrica)
            </strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div>
                <label>Autonomía (km) *</label>
                <input
                  type="number"
                  min="1"
                  value={form.autonomiaKm}
                  onChange={(e) => setForm({ ...form, autonomiaKm: e.target.value })}
                  required={esElectrica}
                />
              </div>
              <div>
                <label>Capacidad de batería (Wh) *</label>
                <input
                  type="number"
                  min="1"
                  value={form.capacidadBateriaWh}
                  onChange={(e) => setForm({ ...form, capacidadBateriaWh: e.target.value })}
                  required={esElectrica}
                />
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={guardarMutation.isPending}>
            {guardarMutation.isPending ? 'Guardando...' : editandoId ? 'Actualizar bicicleta' : 'Registrar bicicleta'}
          </button>
        </div>
      </form>

      {/* Tarjeta Cambio Manual de Estado con Motivo */}
      {biciEstadoModal && (
        <div
          className="card"
          style={{
            border: '2px solid #6e1922',
            backgroundColor: '#fdf8f3',
            marginBottom: '2rem',
          }}
        >
          <h4 style={{ marginTop: 0 }}>
            Cambiar estado manual · {biciEstadoModal.codigoInterno} ({biciEstadoModal.marca} {biciEstadoModal.modelo})
          </h4>
          <p style={{ fontSize: '0.9rem', marginTop: '-0.3rem' }}>
            Estado actual: <strong>{biciEstadoModal.estadoNombre}</strong> · Ejecuta{' '}
            <code>sp_cambiar_estado_bicicleta</code> con auditoría de motivo.
          </p>
          <div style={gridStyle}>
            <div>
              <label>Nuevo estado *</label>
              <select value={estadoNuevo} onChange={(e) => setEstadoNuevo(e.target.value)}>
                {estados.map((est) => (
                  <option key={est.id} value={est.id}>
                    {est.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <label>Motivo del cambio *</label>
              <input
                type="text"
                placeholder="Ej. Revisión preventiva de frenos / Baja por daño estructural"
                value={motivoEstado}
                onChange={(e) => setMotivoEstado(e.target.value)}
              />
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <button type="button" className="btn" onClick={() => setBiciEstadoModal(null)}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={estadoMutation.isPending || !motivoEstado.trim()}
              onClick={() =>
                estadoMutation.mutate({
                  id: biciEstadoModal.idBicicleta,
                  body: { idEstadoNuevo: Number(estadoNuevo), motivo: motivoEstado },
                })
              }
            >
              {estadoMutation.isPending ? 'Aplicando...' : 'Confirmar cambio de estado'}
            </button>
          </div>
        </div>
      )}

      {/* Tabla de Flotilla con filtros y paginación */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <h3 style={{ margin: 0 }}>Flotilla registrada</h3>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              placeholder="Buscar código, marca o serie..."
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setPage(1);
              }}
              style={{ width: '220px' }}
            />
            <select
              value={filtroTipo}
              onChange={(e) => {
                setFiltroTipo(e.target.value);
                setPage(1);
              }}
              style={{ width: '165px' }}
            >
              <option value="">Todos los tipos</option>
              {tipos.map((t) => (
                <option key={t.idTipoBicicleta} value={t.idTipoBicicleta}>
                  {t.nombre}
                </option>
              ))}
            </select>
            <select
              value={filtroEstado}
              onChange={(e) => {
                setFiltroEstado(e.target.value);
                setPage(1);
              }}
              style={{ width: '175px' }}
            >
              <option value="">Todos los estados</option>
              {estados.map((est) => (
                <option key={est.id} value={est.id}>
                  {est.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <QueryState query={bicisQuery} emptyText="No hay bicicletas registradas.">
          {(bicis) => {
            const q = busqueda.trim().toLowerCase();
            const filtradas = (bicis || []).filter((b) => {
              if (filtroTipo && String(b.idTipoBicicleta) !== filtroTipo) return false;
              if (filtroEstado && String(b.idEstadoBicicleta) !== filtroEstado) return false;
              if (!q) return true;
              return (
                b.codigoInterno.toLowerCase().includes(q) ||
                b.numeroSerie.toLowerCase().includes(q) ||
                b.marca.toLowerCase().includes(q) ||
                b.modelo.toLowerCase().includes(q) ||
                b.sucursalNombre.toLowerCase().includes(q)
              );
            });

            const totalPages = Math.max(1, Math.ceil(filtradas.length / pageSize));
            const safePage = Math.min(page, totalPages);
            const paginadas = filtradas.slice((safePage - 1) * pageSize, safePage * pageSize);

            return (
              <>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Foto</th>
                        <th>Código</th>
                        <th>Tipo</th>
                        <th>Marca / Modelo</th>
                        <th>Sucursal</th>
                        <th>Batería</th>
                        <th>Costo</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginadas.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '1.5rem', opacity: 0.75 }}>
                            No hay bicicletas que coincidan con los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        paginadas.map((b) => (
                          <tr key={b.idBicicleta}>
                            <td>
                              {b.fotografia ? (
                                <img
                                  src={b.fotografia}
                                  alt={b.codigoInterno}
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                  style={{
                                    width: '62px',
                                    height: '44px',
                                    objectFit: 'cover',
                                    borderRadius: '6px',
                                    border: '1px solid #d6c7b2',
                                  }}
                                />
                              ) : (
                                <span style={{ fontSize: '0.78rem', opacity: 0.6 }}>Sin foto</span>
                              )}
                            </td>
                            <td>
                              <strong>{b.codigoInterno}</strong>
                              <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>{b.numeroSerie}</div>
                            </td>
                            <td>{b.tipoNombre}</td>
                            <td>
                              <strong>{b.marca} {b.modelo}</strong>
                              <div style={{ fontSize: '0.82rem', opacity: 0.8 }}>
                                Rodada {b.rodada} · Talla {b.tallaCuadro} · {b.color}
                              </div>
                            </td>
                            <td>{b.sucursalNombre}</td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              {b.esElectrica
                                ? `${b.autonomiaKm ?? 0} km · ${b.capacidadBateriaWh ?? 0} Wh`
                                : '—'}
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>{money(b.costoAdquisicion)}</td>
                            <td>
                              <span className="badge">{b.estadoNombre}</span>
                            </td>
                            <td style={{ whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button
                                  type="button"
                                  className="btn"
                                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.86rem' }}
                                  onClick={() => iniciarEdicion(b)}
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '0.35rem 0.7rem', fontSize: '0.86rem' }}
                                  onClick={() => {
                                    setBiciEstadoModal(b);
                                    setEstadoNuevo(String(b.idEstadoBicicleta));
                                    setMotivoEstado('');
                                  }}
                                >
                                  Estado
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  totalItems={filtradas.length}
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