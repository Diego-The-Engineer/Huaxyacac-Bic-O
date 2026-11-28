import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import QueryState from '../QueryState.jsx';
import { api } from '../../api/endpoints.js';
import { fechaCorta, money } from '../../lib/format.js';
import Pagination from './Pagination.jsx';

const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 7, nombre: 'Domingo' },
];

export default function AdminCatalogos({ regiones = [] }) {
  const qc = useQueryClient();
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  // --- Temporadas ---
  const tempQuery = useQuery({ queryKey: ['admin-temporadas'], queryFn: api.adminTemporadas });
  const [tempForm, setTempForm] = useState({ nombre: '', fechaInicio: '', fechaFin: '', porcentajeIncremento: '20' });

  const crearTempMut = useMutation({
    mutationFn: api.adminCrearTemporada,
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Temporada guardada.' });
      setTempForm({ nombre: '', fechaInicio: '', fechaFin: '', porcentajeIncremento: '20' });
      qc.invalidateQueries({ queryKey: ['admin-temporadas'] });
      qc.invalidateQueries({ queryKey: ['temporadas'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'Error al guardar temporada.' }),
  });

  const eliminarTempMut = useMutation({
    mutationFn: api.adminEliminarTemporada,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-temporadas'] });
      qc.invalidateQueries({ queryKey: ['temporadas'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'No se pudo eliminar la temporada.' }),
  });

  // --- Tipos de bicicleta ---
  const tiposQuery = useQuery({ queryKey: ['admin-tipos'], queryFn: api.adminTipos });
  const [tipoEditId, setTipoEditId] = useState(null);
  const [tipoForm, setTipoForm] = useState({
    nombre: '',
    descripcion: '',
    depositoGarantia: '',
    edadRecomendada: '15',
    estaturaRecomendadaCm: '155',
    esElectrica: false,
  });

  const guardarTipoMut = useMutation({
    mutationFn: (body) => (tipoEditId ? api.adminActualizarTipo(tipoEditId, body) : api.adminCrearTipo(body)),
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Tipo de bicicleta guardado.' });
      setTipoEditId(null);
      setTipoForm({
        nombre: '',
        descripcion: '',
        depositoGarantia: '',
        edadRecomendada: '15',
        estaturaRecomendadaCm: '155',
        esElectrica: false,
      });
      qc.invalidateQueries({ queryKey: ['admin-tipos'] });
      qc.invalidateQueries({ queryKey: ['tipos'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'Error al guardar tipo.' }),
  });

  // --- Sucursales y Horarios ---
  const sucQuery = useQuery({ queryKey: ['admin-sucursales'], queryFn: api.adminSucursales });
  const [sucEditId, setSucEditId] = useState(null);
  const [sucForm, setSucForm] = useState({
    nombre: '',
    direccion: '',
    colonia: '',
    telefono: '',
    latitud: '17.0654',
    longitud: '-96.7236',
    estado: 'ACTIVA',
    idRegion: '',
  });

  const guardarSucMut = useMutation({
    mutationFn: (body) => (sucEditId ? api.adminActualizarSucursal(sucEditId, body) : api.adminCrearSucursal(body)),
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Sucursal guardada.' });
      setSucEditId(null);
      setSucForm({
        nombre: '',
        direccion: '',
        colonia: '',
        telefono: '',
        latitud: '17.0654',
        longitud: '-96.7236',
        estado: 'ACTIVA',
        idRegion: '',
      });
      qc.invalidateQueries({ queryKey: ['admin-sucursales'] });
      qc.invalidateQueries({ queryKey: ['sucursales'] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'Error al guardar sucursal.' }),
  });

  const [sucHorarioId, setSucHorarioId] = useState('');
  const horariosQuery = useQuery({
    queryKey: ['admin-horarios', sucHorarioId],
    queryFn: () => api.adminHorariosSucursal(sucHorarioId),
    enabled: Boolean(sucHorarioId),
  });
  const [horarioForm, setHorarioForm] = useState({ diaSemana: '1', horaApertura: '08:00', horaCierre: '20:00' });

  const guardarHorarioMut = useMutation({
    mutationFn: (body) => api.adminGuardarHorario(sucHorarioId, body),
    onSuccess: (r) => {
      setAlerta({ tipo: 'ok', texto: r?.message || 'Horario guardado.' });
      qc.invalidateQueries({ queryKey: ['admin-horarios', sucHorarioId] });
    },
    onError: (e) => setAlerta({ tipo: 'error', texto: e?.message || 'Error al guardar horario.' }),
  });

  const eliminarHorarioMut = useMutation({
    mutationFn: api.adminEliminarHorario,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-horarios', sucHorarioId] }),
  });

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
    gap: '0.85rem',
    marginBottom: '1rem',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      {alerta.texto && (
        <div
          role="alert"
          style={{
            backgroundColor: alerta.tipo === 'ok' ? '#eef7f5' : '#fdecea',
            color: alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922',
            border: `1px solid ${alerta.tipo === 'ok' ? '#1f5c54' : '#6e1922'}`,
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            fontWeight: 500,
          }}
        >
          {alerta.texto}
        </div>
      )}

      {/* 1. TEMPORADAS */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Temporadas especiales (RN-07)</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            crearTempMut.mutate({
              nombre: tempForm.nombre,
              fechaInicio: tempForm.fechaInicio,
              fechaFin: tempForm.fechaFin,
              porcentajeIncremento: Number(tempForm.porcentajeIncremento),
            });
          }}
          style={{ marginBottom: '1.25rem' }}
        >
          <div style={gridStyle}>
            <div>
              <label>Nombre *</label>
              <input
                type="text"
                placeholder="Guelaguetza 2027"
                value={tempForm.nombre}
                onChange={(e) => setTempForm({ ...tempForm, nombre: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Inicio *</label>
              <input
                type="date"
                value={tempForm.fechaInicio}
                onChange={(e) => setTempForm({ ...tempForm, fechaInicio: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Fin *</label>
              <input
                type="date"
                value={tempForm.fechaFin}
                onChange={(e) => setTempForm({ ...tempForm, fechaFin: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Incremento (%) *</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={tempForm.porcentajeIncremento}
                onChange={(e) => setTempForm({ ...tempForm, porcentajeIncremento: e.target.value })}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={crearTempMut.isPending}>
            Agregar temporada
          </button>
        </form>

        <QueryState query={tempQuery} emptyText="Sin temporadas registradas.">
          {(lista) => (
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Inicio</th>
                  <th>Fin</th>
                  <th>Incremento</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(lista || []).map((t) => (
                  <tr key={t.idTemporada}>
                    <td><strong>{t.nombre}</strong></td>
                    <td>{fechaCorta(t.fechaInicio)}</td>
                    <td>{fechaCorta(t.fechaFin)}</td>
                    <td>+{t.porcentajeIncremento}%</td>
                    <td>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '0.25rem 0.6rem' }}
                        onClick={() => eliminarTempMut.mutate(t.idTemporada)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </QueryState>
      </div>

      {/* 2. TIPOS DE BICICLETA */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Categorías / Tipos de bicicleta</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            guardarTipoMut.mutate({
              nombre: tipoForm.nombre,
              descripcion: tipoForm.descripcion,
              depositoGarantia: Number(tipoForm.depositoGarantia),
              edadRecomendada: tipoForm.edadRecomendada ? Number(tipoForm.edadRecomendada) : null,
              estaturaRecomendadaCm: tipoForm.estaturaRecomendadaCm ? Number(tipoForm.estaturaRecomendadaCm) : null,
              esElectrica: tipoForm.esElectrica,
            });
          }}
          style={{ marginBottom: '1.25rem' }}
        >
          <div style={gridStyle}>
            <div>
              <label>Nombre *</label>
              <input
                type="text"
                value={tipoForm.nombre}
                onChange={(e) => setTipoForm({ ...tipoForm, nombre: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Depósito garantía (MXN) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={tipoForm.depositoGarantia}
                onChange={(e) => setTipoForm({ ...tipoForm, depositoGarantia: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Edad mínima</label>
              <input
                type="number"
                min="5"
                value={tipoForm.edadRecomendada}
                onChange={(e) => setTipoForm({ ...tipoForm, edadRecomendada: e.target.value })}
              />
            </div>
            <div>
              <label>Estatura mínima (cm)</label>
              <input
                type="number"
                min="100"
                value={tipoForm.estaturaRecomendadaCm}
                onChange={(e) => setTipoForm({ ...tipoForm, estaturaRecomendadaCm: e.target.value })}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>Descripción</label>
              <input
                type="text"
                value={tipoForm.descripcion}
                onChange={(e) => setTipoForm({ ...tipoForm, descripcion: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <input
                id="chk-electrica"
                type="checkbox"
                checked={tipoForm.esElectrica}
                onChange={(e) => setTipoForm({ ...tipoForm, esElectrica: e.target.checked })}
              />
              <label htmlFor="chk-electrica" style={{ margin: 0 }}>Es categoría eléctrica</label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-primary" disabled={guardarTipoMut.isPending}>
              {tipoEditId ? 'Actualizar tipo' : 'Crear tipo'}
            </button>
            {tipoEditId && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setTipoEditId(null);
                  setTipoForm({
                    nombre: '',
                    descripcion: '',
                    depositoGarantia: '',
                    edadRecomendada: '15',
                    estaturaRecomendadaCm: '155',
                    esElectrica: false,
                  });
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <QueryState query={tiposQuery} emptyText="Sin tipos registrados.">
          {(tipos) => (
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Depósito</th>
                  <th>Edad / Estatura</th>
                  <th>Eléctrica</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(tipos || []).map((t) => (
                  <tr key={t.idTipoBicicleta}>
                    <td>
                      <strong>{t.nombre}</strong>
                      <div style={{ fontSize: '0.82rem', opacity: 0.8 }}>{t.descripcion}</div>
                    </td>
                    <td>{money(t.depositoGarantia)}</td>
                    <td>{t.edadRecomendada ?? '—'} años · {t.estaturaRecomendadaCm ?? '—'} cm</td>
                    <td>{t.esElectrica ? 'Sí' : 'No'}</td>
                    <td>
                      <button
                        type="button"
                        className="btn"
                        style={{ padding: '0.25rem 0.6rem' }}
                        onClick={() => {
                          setTipoEditId(t.idTipoBicicleta);
                          setTipoForm({
                            nombre: t.nombre,
                            descripcion: t.descripcion || '',
                            depositoGarantia: String(t.depositoGarantia),
                            edadRecomendada: t.edadRecomendada ? String(t.edadRecomendada) : '',
                            estaturaRecomendadaCm: t.estaturaRecomendadaCm ? String(t.estaturaRecomendadaCm) : '',
                            esElectrica: t.esElectrica,
                          });
                        }}
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </QueryState>
      </div>

      {/* 3. SUCURSALES Y HORARIOS */}
      <div className="card">
        <h3 style={{ marginTop: 0 }}>Sucursales y horarios de atención</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            guardarSucMut.mutate({
              nombre: sucForm.nombre,
              direccion: sucForm.direccion,
              colonia: sucForm.colonia,
              telefono: sucForm.telefono,
              latitud: Number(sucForm.latitud),
              longitud: Number(sucForm.longitud),
              estado: sucForm.estado,
              idRegion: Number(sucForm.idRegion),
            });
          }}
          style={{ marginBottom: '1.25rem' }}
        >
          <div style={gridStyle}>
            <div>
              <label>Nombre sucursal *</label>
              <input
                type="text"
                value={sucForm.nombre}
                onChange={(e) => setSucForm({ ...sucForm, nombre: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Región *</label>
              <select
                value={sucForm.idRegion}
                onChange={(e) => setSucForm({ ...sucForm, idRegion: e.target.value })}
                required
              >
                <option value="">Selecciona...</option>
                {regiones.map((r) => (
                  <option key={r.id} value={r.id}>{r.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Dirección *</label>
              <input
                type="text"
                value={sucForm.direccion}
                onChange={(e) => setSucForm({ ...sucForm, direccion: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Colonia *</label>
              <input
                type="text"
                value={sucForm.colonia}
                onChange={(e) => setSucForm({ ...sucForm, colonia: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Teléfono *</label>
              <input
                type="text"
                value={sucForm.telefono}
                onChange={(e) => setSucForm({ ...sucForm, telefono: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Latitud *</label>
              <input
                type="number"
                step="0.000001"
                value={sucForm.latitud}
                onChange={(e) => setSucForm({ ...sucForm, latitud: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Longitud *</label>
              <input
                type="number"
                step="0.000001"
                value={sucForm.longitud}
                onChange={(e) => setSucForm({ ...sucForm, longitud: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Estado *</label>
              <select value={sucForm.estado} onChange={(e) => setSucForm({ ...sucForm, estado: e.target.value })}>
                <option value="ACTIVA">ACTIVA</option>
                <option value="INACTIVA">INACTIVA</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-primary" disabled={guardarSucMut.isPending}>
              {sucEditId ? 'Actualizar sucursal' : 'Registrar sucursal'}
            </button>
            {sucEditId && (
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setSucEditId(null);
                  setSucForm({
                    nombre: '',
                    direccion: '',
                    colonia: '',
                    telefono: '',
                    latitud: '17.0654',
                    longitud: '-96.7236',
                    estado: 'ACTIVA',
                    idRegion: '',
                  });
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        <QueryState query={sucQuery} emptyText="Sin sucursales.">
          {(sucs) => (
            <table className="table" style={{ marginBottom: '1.5rem' }}>
              <thead>
                <tr>
                  <th>Sucursal</th>
                  <th>Dirección</th>
                  <th>Región</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {(sucs || []).map((s) => (
                  <tr key={s.idSucursal}>
                    <td><strong>{s.nombre}</strong></td>
                    <td>{s.direccion}, {s.colonia} · Tel. {s.telefono}</td>
                    <td>{s.regionNombre}</td>
                    <td><span className="badge">{s.estado}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn"
                        style={{ marginRight: '0.4rem', padding: '0.25rem 0.6rem' }}
                        onClick={() => {
                          setSucEditId(s.idSucursal);
                          setSucForm({
                            nombre: s.nombre,
                            direccion: s.direccion,
                            colonia: s.colonia,
                            telefono: s.telefono,
                            latitud: String(s.latitud),
                            longitud: String(s.longitud),
                            estado: s.estado,
                            idRegion: String(s.idRegion),
                          });
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '0.25rem 0.6rem' }}
                        onClick={() => setSucHorarioId(String(s.idSucursal))}
                      >
                        Horarios
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </QueryState>

        {sucHorarioId && (
          <div style={{ backgroundColor: '#faf6f0', border: '1px solid #d6c7b2', borderRadius: '8px', padding: '1rem' }}>
            <h4 style={{ marginTop: 0 }}>Horarios de la sucursal #{sucHorarioId}</h4>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                guardarHorarioMut.mutate({
                  diaSemana: Number(horarioForm.diaSemana),
                  horaApertura: horarioForm.horaApertura,
                  horaCierre: horarioForm.horaCierre,
                });
              }}
              style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '1rem' }}
            >
              <div>
                <label>Día de la semana</label>
                <select
                  value={horarioForm.diaSemana}
                  onChange={(e) => setHorarioForm({ ...horarioForm, diaSemana: e.target.value })}
                >
                  {DIAS_SEMANA.map((d) => (
                    <option key={d.id} value={d.id}>{d.id} · {d.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Apertura (HH:MM)</label>
                <input
                  type="time"
                  value={horarioForm.horaApertura}
                  onChange={(e) => setHorarioForm({ ...horarioForm, horaApertura: e.target.value })}
                  required
                />
              </div>
              <div>
                <label>Cierre (HH:MM)</label>
                <input
                  type="time"
                  value={horarioForm.horaCierre}
                  onChange={(e) => setHorarioForm({ ...horarioForm, horaCierre: e.target.value })}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">Guardar día</button>
            </form>

            <QueryState query={horariosQuery} emptyText="Sin horarios configurados para esta sucursal.">
              {(horarios) => (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Día</th>
                      <th>Apertura</th>
                      <th>Cierre</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(horarios || []).map((h) => {
                      const dia = DIAS_SEMANA.find((d) => d.id === h.diaSemana);
                      return (
                        <tr key={h.idHorario}>
                          <td>{dia ? dia.nombre : `Día ${h.diaSemana}`}</td>
                          <td>{h.horaApertura}</td>
                          <td>{h.horaCierre}</td>
                          <td>
                            <button
                              type="button"
                              className="btn"
                              style={{ padding: '0.2rem 0.5rem' }}
                              onClick={() => eliminarHorarioMut.mutate(h.idHorario)}
                            >
                              Quitar
                            </button>
                          </td>
                        </tr>
                        
                      );
                    })}
                  </tbody>
                </table>
              )}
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
            </QueryState>
          </div>
        )}
      </div>
    </div>
  );
}