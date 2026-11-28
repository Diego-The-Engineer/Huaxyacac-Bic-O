import { http } from './client.js';

export const api = {
  // --- Auth & Perfil ---
  login: (body) => http.post('/auth/login', body),
  me: () => http.get('/auth/me'),
  registro: (body) => http.post('/auth/registro', body),
  perfil: () => http.get('/perfil'),
  actualizarPerfil: (body) => http.put('/perfil', body),
  cambiarPassword: (body) => http.post('/perfil/password', body),

  // --- Catálogo público ---
  tipos: () => http.get('/catalogo/tipos'),
  sucursales: () => http.get('/catalogo/sucursales'),
  temporadas: () => http.get('/catalogo/temporadas'),
  paises: () => http.get('/catalogo/paises'),
  identificaciones: () => http.get('/catalogo/identificaciones'),

  // --- Reservas ---
  cotizar: ({ idTipo, inicio, fin, cantidad }) =>
    http.get('/reservas/cotizacion', { idTipo, inicio, fin, cantidad }),
  crearReserva: (body) => http.post('/reservas', body),
  disponibilidad: ({ idTipo, idSucursal, inicio, fin }) =>
    http.get('/disponibilidad', { idTipo, idSucursal, inicio, fin }),
  pagarAnticipo: (folio, body) => http.post(`/reservas/${folio}/anticipo`, body),
  misReservas: () => http.get('/reservas/mias'),
  detalleReserva: (folio) => http.get(`/reservas/${folio}`),
  cancelarReserva: (f) => http.post(`/reservas/${f}/cancelar`),

  // --- Mostrador (JR-12, JR-13, JR-14) ---
  mostradorAgenda: ({ idSucursal, fecha }) =>
    http.get('/mostrador/agenda', { idSucursal, ...(fecha ? { fecha } : {}) }),
  mostradorDetalleReserva: (folio) => http.get(`/mostrador/reservas/${folio}`),
  mostradorReemplazos: (folio, idTipoBicicleta) =>
    http.get(`/mostrador/reservas/${folio}/reemplazos`, { idTipoBicicleta }),
  mostradorReemplazarBici: (folio, body) => http.post(`/mostrador/reservas/${folio}/reemplazar`, body),
  mostradorRegistrarRevision: (folio, body) => http.post(`/mostrador/reservas/${folio}/revisiones`, body),
  mostradorEntrega: (folio, body) => http.post(`/mostrador/reservas/${folio}/entrega`, body),
  mostradorCargoDano: (folio, body) => http.post(`/mostrador/reservas/${folio}/cargos-dano`, body),
  mostradorDevolucion: (folio, body) => http.post(`/mostrador/reservas/${folio}/devolucion`, body),

  // --- Taller (JR-15) ---
  tallerBicicletas: () => http.get('/taller/bicicletas'),
  tallerAbrirOrden: (body) => http.post('/taller/ordenes', body),
  tallerAgregarRefaccion: (idOrden, body) => http.post(`/taller/ordenes/${idOrden}/refacciones`, body),
  tallerCerrarOrden: (idOrden, body) => http.post(`/taller/ordenes/${idOrden}/cierre`, body),

  // --- Administración (JR-16) ---
  adminCatalogos: () => http.get('/admin/catalogos'),
  adminBicicletas: () => http.get('/admin/bicicletas'),
  adminCrearBicicleta: (body) => http.post('/admin/bicicletas', body),
  adminActualizarBicicleta: (id, body) => http.put(`/admin/bicicletas/${id}`, body),
  adminCambiarEstadoBici: (id, body) => http.patch(`/admin/bicicletas/${id}/estado`, body),

  adminTarifas: () => http.get('/admin/tarifas'),
  adminCambiarTarifa: (body) => http.post('/admin/tarifas', body),

  adminTemporadas: () => http.get('/admin/temporadas'),
  adminCrearTemporada: (body) => http.post('/admin/temporadas', body),
  adminActualizarTemporada: (id, body) => http.put(`/admin/temporadas/${id}`, body),
  adminEliminarTemporada: (id) => http.delete(`/admin/temporadas/${id}`),

  adminTipos: () => http.get('/admin/tipos'),
  adminCrearTipo: (body) => http.post('/admin/tipos', body),
  adminActualizarTipo: (id, body) => http.put(`/admin/tipos/${id}`, body),

  adminSucursales: () => http.get('/admin/sucursales'),
  adminCrearSucursal: (body) => http.post('/admin/sucursales', body),
  adminActualizarSucursal: (id, body) => http.put(`/admin/sucursales/${id}`, body),
  adminHorariosSucursal: (id) => http.get(`/admin/sucursales/${id}/horarios`),
  adminGuardarHorario: (id, body) => http.post(`/admin/sucursales/${id}/horarios`, body),
  adminEliminarHorario: (idHorario) => http.delete(`/admin/horarios/${idHorario}`),

  adminUsuarios: () => http.get('/admin/usuarios'),
  adminCrearEmpleado: (body) => http.post('/admin/usuarios/empleados', body),
  adminCambiarEstadoUsuario: (id, body) => http.patch(`/admin/usuarios/${id}/estado`, body),

  // --- Reportes (JR-17) ---
  reportesIngresos: ({ desde, hasta } = {}) =>
    http.get('/reportes/ingresos', {
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
    }),
  reportesRanking: () => http.get('/reportes/ranking-bicicletas'),
  reportesOcupacion: () => http.get('/reportes/ocupacion'),
  reportesResumenEstados: () => http.get('/reportes/resumen-estados'),
  reportesAlertasRevision: () => http.get('/reportes/alertas-revision'),

  adminRegiones: () => http.get('/admin/regiones'),
  adminCrearRegion: (body) => http.post('/admin/regiones', body),
  adminActualizarRegion: (id, body) => http.put(`/admin/regiones/${id}`, body),
  adminEliminarRegion: (id) => http.delete(`/admin/regiones/${id}`),
};