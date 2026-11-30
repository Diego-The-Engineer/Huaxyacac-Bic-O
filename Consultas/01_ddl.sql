SET DEFINE OFF
ALTER SESSION SET TIME_ZONE = 'America/Mexico_City';

CREATE SEQUENCE seq_folio_reserva START WITH 100 INCREMENT BY 1 NOCACHE NOCYCLE;

CREATE TABLE rol (
  id_rol NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(30) NOT NULL,
  CONSTRAINT pk_rol PRIMARY KEY (id_rol),
  CONSTRAINT uq_rol_nombre UNIQUE (nombre)
);

CREATE TABLE usuario (
  id_usuario NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_rol NUMBER(10) NOT NULL,
  nombres VARCHAR2(60) NOT NULL,
  apellidos VARCHAR2(80) NOT NULL,
  correo VARCHAR2(120) NOT NULL,
  telefono VARCHAR2(20) NOT NULL,
  password_hash VARCHAR2(255) NOT NULL,
  estado_cuenta VARCHAR2(10) DEFAULT 'ACTIVA' NOT NULL,
  fecha_alta DATE DEFAULT CURRENT_DATE NOT NULL,
  ultimo_acceso DATE,
  CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
  CONSTRAINT uq_usuario_correo UNIQUE (correo),
  CONSTRAINT chk_usuario_estado CHECK (estado_cuenta IN ('ACTIVA','BLOQUEADA')),
  CONSTRAINT chk_usuario_correo CHECK (REGEXP_LIKE(correo, '^[^@ ]+@[^@ ]+\.[^@ ]+$')),
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol (id_rol)
);

CREATE TABLE pais (
  id_pais NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(60) NOT NULL,
  codigo_iso CHAR(2) NOT NULL,
  CONSTRAINT pk_pais PRIMARY KEY (id_pais),
  CONSTRAINT uq_pais_nombre UNIQUE (nombre),
  CONSTRAINT uq_pais_iso UNIQUE (codigo_iso),
  CONSTRAINT chk_pais_iso CHECK (REGEXP_LIKE(codigo_iso, '^[A-Z]{2}$'))
);

CREATE TABLE tipo_identificacion (
  id_tipo_identificacion NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(40) NOT NULL,
  CONSTRAINT pk_tipo_identificacion PRIMARY KEY (id_tipo_identificacion),
  CONSTRAINT uq_tipo_ident_nombre UNIQUE (nombre)
);

CREATE TABLE cliente (
  id_cliente NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_usuario NUMBER(10) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  id_pais NUMBER(10) NOT NULL,
  CONSTRAINT pk_cliente PRIMARY KEY (id_cliente),
  CONSTRAINT uq_cliente_usuario UNIQUE (id_usuario),
  CONSTRAINT chk_cliente_nacimiento CHECK (fecha_nacimiento >= DATE '1900-01-01'),
  CONSTRAINT fk_cliente_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_cliente_pais FOREIGN KEY (id_pais) REFERENCES pais (id_pais)
);

CREATE TABLE contacto_emergencia (
  id_contacto_emergencia NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_cliente NUMBER(10) NOT NULL,
  nombre VARCHAR2(60) NOT NULL,
  apellidos VARCHAR2(80),
  parentesco VARCHAR2(30) NOT NULL,
  telefono VARCHAR2(20) NOT NULL,
  correo VARCHAR2(120),
  CONSTRAINT pk_contacto_emergencia PRIMARY KEY (id_contacto_emergencia),
  CONSTRAINT uq_contacto_cliente UNIQUE (id_cliente),
  CONSTRAINT fk_contacto_cliente FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente) ON DELETE CASCADE
);

CREATE TABLE identificacion_cliente (
  id_identificacion NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_cliente NUMBER(10) NOT NULL,
  id_tipo_identificacion NUMBER(10) NOT NULL,
  numero_identificacion VARCHAR2(40) NOT NULL,
  es_principal CHAR(1) DEFAULT 'N' NOT NULL,
  CONSTRAINT pk_identificacion_cliente PRIMARY KEY (id_identificacion),
  CONSTRAINT uq_ident_tipo_numero UNIQUE (id_tipo_identificacion, numero_identificacion),
  CONSTRAINT uq_ident_cliente_tipo UNIQUE (id_cliente, id_tipo_identificacion),
  CONSTRAINT chk_ident_principal CHECK (es_principal IN ('S','N')),
  CONSTRAINT chk_ident_numero CHECK (numero_identificacion = UPPER(TRIM(numero_identificacion))),
  CONSTRAINT fk_ident_cliente FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente) ON DELETE CASCADE,
  CONSTRAINT fk_ident_tipo FOREIGN KEY (id_tipo_identificacion) REFERENCES tipo_identificacion (id_tipo_identificacion)
);

CREATE TABLE region (
  id_region NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(60) NOT NULL,
  CONSTRAINT pk_region PRIMARY KEY (id_region),
  CONSTRAINT uq_region_nombre UNIQUE (nombre)
);

CREATE TABLE sucursal (
  id_sucursal NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(60) NOT NULL,
  direccion VARCHAR2(150) NOT NULL,
  colonia VARCHAR2(80) NOT NULL,
  telefono VARCHAR2(20) NOT NULL,
  latitud NUMBER(9,6) NOT NULL,
  longitud NUMBER(9,6) NOT NULL,
  estado VARCHAR2(10) DEFAULT 'ACTIVA' NOT NULL,
  id_region NUMBER(10) NOT NULL,
  CONSTRAINT pk_sucursal PRIMARY KEY (id_sucursal),
  CONSTRAINT uq_sucursal_nombre UNIQUE (nombre),
  CONSTRAINT chk_sucursal_estado CHECK (estado IN ('ACTIVA','INACTIVA')),
  CONSTRAINT chk_sucursal_latitud CHECK (latitud BETWEEN -90 AND 90),
  CONSTRAINT chk_sucursal_longitud CHECK (longitud BETWEEN -180 AND 180),
  CONSTRAINT fk_sucursal_region FOREIGN KEY (id_region) REFERENCES region (id_region)
);

CREATE TABLE empleado (
  id_empleado NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_usuario NUMBER(10) NOT NULL,
  id_sucursal NUMBER(10) NOT NULL,
  CONSTRAINT pk_empleado PRIMARY KEY (id_empleado),
  CONSTRAINT uq_empleado_usuario UNIQUE (id_usuario),
  CONSTRAINT fk_empleado_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_empleado_sucursal FOREIGN KEY (id_sucursal) REFERENCES sucursal (id_sucursal)
);

CREATE TABLE horario (
  id_horario NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_sucursal NUMBER(10) NOT NULL,
  dia_semana NUMBER(1) NOT NULL,
  hora_apertura VARCHAR2(5) NOT NULL,
  hora_cierre VARCHAR2(5) NOT NULL,
  CONSTRAINT pk_horario PRIMARY KEY (id_horario),
  CONSTRAINT uq_horario_sucursal_dia UNIQUE (id_sucursal, dia_semana),
  CONSTRAINT chk_horario_dia CHECK (dia_semana BETWEEN 1 AND 7),
  CONSTRAINT chk_horario_apertura CHECK (REGEXP_LIKE(hora_apertura, '^([01][0-9]|2[0-3]):[0-5][0-9]$')),
  CONSTRAINT chk_horario_cierre CHECK (REGEXP_LIKE(hora_cierre, '^([01][0-9]|2[0-3]):[0-5][0-9]$')),
  CONSTRAINT chk_horario_rango CHECK (hora_cierre > hora_apertura),
  CONSTRAINT fk_horario_sucursal FOREIGN KEY (id_sucursal) REFERENCES sucursal (id_sucursal) ON DELETE CASCADE
);

CREATE TABLE tipo_bicicleta (
  id_tipo_bicicleta NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(40) NOT NULL,
  descripcion VARCHAR2(500),
  deposito_garantia NUMBER(8,2) NOT NULL,
  edad_recomendada NUMBER(2),
  estatura_recomendada_cm NUMBER(3),
  es_electrica CHAR(1) DEFAULT 'N' NOT NULL,
  CONSTRAINT pk_tipo_bicicleta PRIMARY KEY (id_tipo_bicicleta),
  CONSTRAINT uq_tipo_bici_nombre UNIQUE (nombre),
  CONSTRAINT chk_tipo_bici_deposito CHECK (deposito_garantia >= 0),
  CONSTRAINT chk_tipo_bici_electrica CHECK (es_electrica IN ('S','N'))
);

CREATE TABLE estado_bicicleta (
  id_estado_bicicleta NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(30) NOT NULL,
  permite_renta CHAR(1) DEFAULT 'N' NOT NULL,
  CONSTRAINT pk_estado_bicicleta PRIMARY KEY (id_estado_bicicleta),
  CONSTRAINT uq_estado_bici_nombre UNIQUE (nombre),
  CONSTRAINT chk_estado_bici_permite CHECK (permite_renta IN ('S','N'))
);

CREATE TABLE tarifa (
  id_tarifa NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_tipo_bicicleta NUMBER(10) NOT NULL,
  precio_hora NUMBER(8,2) NOT NULL,
  precio_dia NUMBER(8,2) NOT NULL,
  vigente_desde DATE NOT NULL,
  vigente_hasta DATE,
  CONSTRAINT pk_tarifa PRIMARY KEY (id_tarifa),
  CONSTRAINT uq_tarifa_tipo_desde UNIQUE (id_tipo_bicicleta, vigente_desde),
  CONSTRAINT chk_tarifa_precios CHECK (precio_hora > 0 AND precio_dia > precio_hora),
  CONSTRAINT chk_tarifa_vigencia CHECK (vigente_hasta IS NULL OR vigente_hasta >= vigente_desde),
  CONSTRAINT fk_tarifa_tipo FOREIGN KEY (id_tipo_bicicleta) REFERENCES tipo_bicicleta (id_tipo_bicicleta)
);

CREATE TABLE bicicleta (
  id_bicicleta NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  codigo_interno VARCHAR2(10) NOT NULL,
  numero_serie VARCHAR2(40) NOT NULL,
  id_tipo_bicicleta NUMBER(10) NOT NULL,
  id_sucursal_actual NUMBER(10) NOT NULL,
  id_estado_bicicleta NUMBER(10) NOT NULL,
  marca VARCHAR2(40) NOT NULL,
  modelo VARCHAR2(40) NOT NULL,
  rodada VARCHAR2(10) NOT NULL,
  talla_cuadro VARCHAR2(10) NOT NULL,
  color VARCHAR2(30) NOT NULL,
  anio NUMBER(4) NOT NULL,
  fecha_adquisicion DATE DEFAULT CURRENT_DATE NOT NULL,
  costo_adquisicion NUMBER(10,2) NOT NULL,
  fotografia VARCHAR2(300),
  CONSTRAINT pk_bicicleta PRIMARY KEY (id_bicicleta),
  CONSTRAINT uq_bicicleta_codigo UNIQUE (codigo_interno),
  CONSTRAINT uq_bicicleta_serie UNIQUE (numero_serie),
  CONSTRAINT chk_bicicleta_codigo CHECK (REGEXP_LIKE(codigo_interno, '^[A-Z]{3}-[0-9]{3}$')),
  CONSTRAINT chk_bicicleta_anio CHECK (anio BETWEEN 1990 AND 2100),
  CONSTRAINT chk_bicicleta_costo CHECK (costo_adquisicion >= 0),
  CONSTRAINT fk_bicicleta_tipo FOREIGN KEY (id_tipo_bicicleta) REFERENCES tipo_bicicleta (id_tipo_bicicleta),
  CONSTRAINT fk_bicicleta_sucursal FOREIGN KEY (id_sucursal_actual) REFERENCES sucursal (id_sucursal),
  CONSTRAINT fk_bicicleta_estado FOREIGN KEY (id_estado_bicicleta) REFERENCES estado_bicicleta (id_estado_bicicleta)
);

CREATE TABLE bicicleta_electrica (
  id_bicicleta NUMBER(10) NOT NULL,
  autonomia_km NUMBER(5,1) NOT NULL,
  capacidad_bateria_wh NUMBER(6,1) NOT NULL,
  CONSTRAINT pk_bicicleta_electrica PRIMARY KEY (id_bicicleta),
  CONSTRAINT chk_electrica_autonomia CHECK (autonomia_km > 0),
  CONSTRAINT chk_electrica_bateria CHECK (capacidad_bateria_wh > 0),
  CONSTRAINT fk_electrica_bicicleta FOREIGN KEY (id_bicicleta) REFERENCES bicicleta (id_bicicleta) ON DELETE CASCADE
);

CREATE TABLE historial_bicicleta (
  id_historial NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_bicicleta NUMBER(10) NOT NULL,
  id_estado_anterior NUMBER(10) NOT NULL,
  id_estado_nuevo NUMBER(10) NOT NULL,
  fecha_hora DATE DEFAULT CURRENT_DATE NOT NULL,
  motivo VARCHAR2(300),
  id_usuario NUMBER(10),
  CONSTRAINT pk_historial_bicicleta PRIMARY KEY (id_historial),
  CONSTRAINT chk_historial_cambio CHECK (id_estado_anterior <> id_estado_nuevo),
  CONSTRAINT fk_historial_bicicleta FOREIGN KEY (id_bicicleta) REFERENCES bicicleta (id_bicicleta),
  CONSTRAINT fk_historial_est_anterior FOREIGN KEY (id_estado_anterior) REFERENCES estado_bicicleta (id_estado_bicicleta),
  CONSTRAINT fk_historial_est_nuevo FOREIGN KEY (id_estado_nuevo) REFERENCES estado_bicicleta (id_estado_bicicleta),
  CONSTRAINT fk_historial_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
);

CREATE TABLE temporada (
  id_temporada NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(60) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  porcentaje_incremento NUMBER(5,2) NOT NULL,
  CONSTRAINT pk_temporada PRIMARY KEY (id_temporada),
  CONSTRAINT uq_temporada_nombre_ini UNIQUE (nombre, fecha_inicio),
  CONSTRAINT chk_temporada_fechas CHECK (fecha_fin >= fecha_inicio),
  CONSTRAINT chk_temporada_pct CHECK (porcentaje_incremento BETWEEN 0 AND 100)
);

CREATE TABLE reserva (
  id_reserva NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  folio VARCHAR2(20) NOT NULL,
  id_cliente NUMBER(10) NOT NULL,
  id_sucursal_recogida NUMBER(10) NOT NULL,
  id_sucursal_devolucion NUMBER(10) NOT NULL,
  id_temporada NUMBER(10),
  fecha_creacion DATE DEFAULT CURRENT_DATE NOT NULL,
  inicio_programado DATE NOT NULL,
  fin_programado DATE NOT NULL,
  estado VARCHAR2(20) DEFAULT 'PENDIENTE_PAGO' NOT NULL,
  total_estimado NUMBER(10,2) DEFAULT 0 NOT NULL,
  entrega_real DATE,
  devolucion_real DATE,
  id_sucursal_devolucion_real NUMBER(10),
  id_usuario_entrega NUMBER(10),
  id_usuario_recibe NUMBER(10),
  CONSTRAINT pk_reserva PRIMARY KEY (id_reserva),
  CONSTRAINT uq_reserva_folio UNIQUE (folio),
  CONSTRAINT chk_reserva_folio CHECK (REGEXP_LIKE(folio, '^R-[0-9]{4}-[0-9]{4,}$')),
  CONSTRAINT chk_reserva_estado CHECK (estado IN ('PENDIENTE_PAGO','CONFIRMADA','EN_CURSO','FINALIZADA','CANCELADA','NO_PRESENTADA')),
  CONSTRAINT chk_reserva_fechas CHECK (fin_programado > inicio_programado),
  CONSTRAINT chk_reserva_total CHECK (total_estimado >= 0),
  CONSTRAINT chk_reserva_real CHECK (devolucion_real IS NULL OR (entrega_real IS NOT NULL AND devolucion_real >= entrega_real)),
  CONSTRAINT fk_reserva_cliente FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente),
  CONSTRAINT fk_reserva_suc_recogida FOREIGN KEY (id_sucursal_recogida) REFERENCES sucursal (id_sucursal),
  CONSTRAINT fk_reserva_suc_devolucion FOREIGN KEY (id_sucursal_devolucion) REFERENCES sucursal (id_sucursal),
  CONSTRAINT fk_reserva_temporada FOREIGN KEY (id_temporada) REFERENCES temporada (id_temporada),
  CONSTRAINT fk_reserva_suc_dev_real FOREIGN KEY (id_sucursal_devolucion_real) REFERENCES sucursal (id_sucursal),
  CONSTRAINT fk_reserva_usuario_entrega FOREIGN KEY (id_usuario_entrega) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_reserva_usuario_recibe FOREIGN KEY (id_usuario_recibe) REFERENCES usuario (id_usuario)
);

CREATE TABLE detalle_reserva (
  id_detalle_reserva NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_reserva NUMBER(10) NOT NULL,
  id_bicicleta NUMBER(10) NOT NULL,
  id_tarifa NUMBER(10) NOT NULL,
  precio_hora_aplicado NUMBER(8,2) NOT NULL,
  precio_dia_aplicado NUMBER(8,2) NOT NULL,
  porcentaje_temporada_aplicado NUMBER(5,2) DEFAULT 0 NOT NULL,
  deposito_aplicado NUMBER(8,2) NOT NULL,
  subtotal NUMBER(10,2) NOT NULL,
  CONSTRAINT pk_detalle_reserva PRIMARY KEY (id_detalle_reserva),
  CONSTRAINT uq_detalle_reserva_bici UNIQUE (id_reserva, id_bicicleta),
  CONSTRAINT chk_detalle_precios CHECK (precio_hora_aplicado > 0 AND precio_dia_aplicado > 0),
  CONSTRAINT chk_detalle_pct CHECK (porcentaje_temporada_aplicado >= 0),
  CONSTRAINT chk_detalle_deposito CHECK (deposito_aplicado >= 0),
  CONSTRAINT chk_detalle_subtotal CHECK (subtotal >= 0),
  CONSTRAINT fk_detalle_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva),
  CONSTRAINT fk_detalle_bicicleta FOREIGN KEY (id_bicicleta) REFERENCES bicicleta (id_bicicleta),
  CONSTRAINT fk_detalle_tarifa FOREIGN KEY (id_tarifa) REFERENCES tarifa (id_tarifa)
);

CREATE TABLE punto_inspeccion (
  id_punto_inspeccion NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(60) NOT NULL,
  descripcion VARCHAR2(300),
  CONSTRAINT pk_punto_inspeccion PRIMARY KEY (id_punto_inspeccion),
  CONSTRAINT uq_punto_insp_nombre UNIQUE (nombre)
);

CREATE TABLE punto_inspeccion_tipo (
  id_punto_inspeccion NUMBER(10) NOT NULL,
  id_tipo_bicicleta NUMBER(10) NOT NULL,
  CONSTRAINT pk_punto_inspeccion_tipo PRIMARY KEY (id_punto_inspeccion, id_tipo_bicicleta),
  CONSTRAINT fk_pit_punto FOREIGN KEY (id_punto_inspeccion) REFERENCES punto_inspeccion (id_punto_inspeccion) ON DELETE CASCADE,
  CONSTRAINT fk_pit_tipo FOREIGN KEY (id_tipo_bicicleta) REFERENCES tipo_bicicleta (id_tipo_bicicleta) ON DELETE CASCADE
);

CREATE TABLE revision (
  id_revision NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_bicicleta NUMBER(10) NOT NULL,
  id_usuario NUMBER(10) NOT NULL,
  id_reserva NUMBER(10),
  tipo_revision VARCHAR2(10) NOT NULL,
  fecha_hora DATE DEFAULT CURRENT_DATE NOT NULL,
  observaciones VARCHAR2(500),
  resultado_general VARCHAR2(15) DEFAULT 'CORRECTA' NOT NULL,
  CONSTRAINT pk_revision PRIMARY KEY (id_revision),
  CONSTRAINT chk_revision_tipo CHECK (tipo_revision IN ('ENTREGA','DEVOLUCION','PERIODICA')),
  CONSTRAINT chk_revision_resultado CHECK (resultado_general IN ('CORRECTA','CON_AJUSTES','CON_FALLAS')),
  CONSTRAINT chk_revision_reserva CHECK ((tipo_revision = 'PERIODICA' AND id_reserva IS NULL) OR (tipo_revision <> 'PERIODICA' AND id_reserva IS NOT NULL)),
  CONSTRAINT fk_revision_bicicleta FOREIGN KEY (id_bicicleta) REFERENCES bicicleta (id_bicicleta),
  CONSTRAINT fk_revision_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario),
  CONSTRAINT fk_revision_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva)
);

CREATE TABLE detalle_revision (
  id_detalle_revision NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_revision NUMBER(10) NOT NULL,
  id_punto_inspeccion NUMBER(10) NOT NULL,
  resultado VARCHAR2(15) NOT NULL,
  comentario VARCHAR2(300),
  CONSTRAINT pk_detalle_revision PRIMARY KEY (id_detalle_revision),
  CONSTRAINT uq_detalle_rev_punto UNIQUE (id_revision, id_punto_inspeccion),
  CONSTRAINT chk_detalle_rev_resultado CHECK (resultado IN ('CORRECTO','REQUIERE_AJUSTE','FALLA')),
  CONSTRAINT fk_detalle_rev_revision FOREIGN KEY (id_revision) REFERENCES revision (id_revision) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_rev_punto FOREIGN KEY (id_punto_inspeccion) REFERENCES punto_inspeccion (id_punto_inspeccion)
);

CREATE TABLE orden_mantenimiento (
  id_orden_mantenimiento NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_bicicleta NUMBER(10) NOT NULL,
  id_revision NUMBER(10),
  id_usuario_responsable NUMBER(10) NOT NULL,
  descripcion_trabajo VARCHAR2(500) NOT NULL,
  costo_mano_obra NUMBER(10,2) DEFAULT 0 NOT NULL,
  fecha_inicio DATE DEFAULT CURRENT_DATE NOT NULL,
  fecha_fin DATE,
  resultado_cierre VARCHAR2(15),
  CONSTRAINT pk_orden_mantenimiento PRIMARY KEY (id_orden_mantenimiento),
  CONSTRAINT chk_orden_costo CHECK (costo_mano_obra >= 0),
  CONSTRAINT chk_orden_resultado CHECK (resultado_cierre IN ('DISPONIBLE','FUERA_SERVICIO','BAJA')),
  CONSTRAINT chk_orden_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio),
  CONSTRAINT chk_orden_cierre CHECK ((fecha_fin IS NULL AND resultado_cierre IS NULL) OR (fecha_fin IS NOT NULL AND resultado_cierre IS NOT NULL)),
  CONSTRAINT fk_orden_bicicleta FOREIGN KEY (id_bicicleta) REFERENCES bicicleta (id_bicicleta),
  CONSTRAINT fk_orden_revision FOREIGN KEY (id_revision) REFERENCES revision (id_revision),
  CONSTRAINT fk_orden_usuario FOREIGN KEY (id_usuario_responsable) REFERENCES usuario (id_usuario)
);

CREATE TABLE refaccion_mantenimiento (
  id_refaccion NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_orden_mantenimiento NUMBER(10) NOT NULL,
  descripcion VARCHAR2(200) NOT NULL,
  cantidad NUMBER(4) NOT NULL,
  costo_unitario NUMBER(10,2) NOT NULL,
  CONSTRAINT pk_refaccion_mantenimiento PRIMARY KEY (id_refaccion),
  CONSTRAINT chk_refaccion_cantidad CHECK (cantidad > 0),
  CONSTRAINT chk_refaccion_costo CHECK (costo_unitario >= 0),
  CONSTRAINT fk_refaccion_orden FOREIGN KEY (id_orden_mantenimiento) REFERENCES orden_mantenimiento (id_orden_mantenimiento) ON DELETE CASCADE
);

CREATE TABLE cargo (
  id_cargo NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_detalle_reserva NUMBER(10) NOT NULL,
  id_detalle_revision NUMBER(10),
  tipo VARCHAR2(10) NOT NULL,
  minutos_retraso NUMBER(6),
  descripcion VARCHAR2(300),
  monto NUMBER(10,2) NOT NULL,
  fecha_hora DATE DEFAULT CURRENT_DATE NOT NULL,
  CONSTRAINT pk_cargo PRIMARY KEY (id_cargo),
  CONSTRAINT chk_cargo_tipo CHECK (tipo IN ('RETRASO','DANO')),
  CONSTRAINT chk_cargo_monto CHECK (monto >= 0),
  CONSTRAINT chk_cargo_minutos CHECK ((tipo = 'RETRASO' AND minutos_retraso > 0) OR (tipo = 'DANO' AND minutos_retraso IS NULL)),
  CONSTRAINT chk_cargo_revision CHECK ((tipo = 'RETRASO' AND id_detalle_revision IS NULL) OR tipo = 'DANO'),
  CONSTRAINT fk_cargo_detalle_reserva FOREIGN KEY (id_detalle_reserva) REFERENCES detalle_reserva (id_detalle_reserva),
  CONSTRAINT fk_cargo_detalle_revision FOREIGN KEY (id_detalle_revision) REFERENCES detalle_revision (id_detalle_revision)
);

CREATE TABLE concepto_pago (
  id_concepto_pago NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  nombre VARCHAR2(40) NOT NULL,
  es_ingreso CHAR(1) NOT NULL,
  afecta_ingresos CHAR(1) NOT NULL,
  CONSTRAINT pk_concepto_pago PRIMARY KEY (id_concepto_pago),
  CONSTRAINT uq_concepto_pago_nombre UNIQUE (nombre),
  CONSTRAINT chk_concepto_ingreso CHECK (es_ingreso IN ('S','N')),
  CONSTRAINT chk_concepto_afecta CHECK (afecta_ingresos IN ('S','N'))
);

CREATE TABLE pago (
  id_pago NUMBER(10) GENERATED ALWAYS AS IDENTITY,
  id_reserva NUMBER(10) NOT NULL,
  id_concepto_pago NUMBER(10) NOT NULL,
  id_usuario NUMBER(10),
  fecha_hora DATE DEFAULT CURRENT_DATE NOT NULL,
  monto NUMBER(10,2) NOT NULL,
  metodo VARCHAR2(15) NOT NULL,
  ultimos4_tarjeta CHAR(4),
  referencia VARCHAR2(60),
  CONSTRAINT pk_pago PRIMARY KEY (id_pago),
  CONSTRAINT chk_pago_monto CHECK (monto > 0),
  CONSTRAINT chk_pago_metodo CHECK (metodo IN ('EFECTIVO','TARJETA','TRANSFERENCIA')),
  CONSTRAINT chk_pago_ult4 CHECK (ultimos4_tarjeta IS NULL OR REGEXP_LIKE(ultimos4_tarjeta, '^[0-9]{4}$')),
  CONSTRAINT chk_pago_tarjeta CHECK (metodo = 'TARJETA' OR ultimos4_tarjeta IS NULL),
  CONSTRAINT fk_pago_reserva FOREIGN KEY (id_reserva) REFERENCES reserva (id_reserva),
  CONSTRAINT fk_pago_concepto FOREIGN KEY (id_concepto_pago) REFERENCES concepto_pago (id_concepto_pago),
  CONSTRAINT fk_pago_usuario FOREIGN KEY (id_usuario) REFERENCES usuario (id_usuario)
);

CREATE INDEX ix_usuario_rol ON usuario (id_rol);
CREATE INDEX ix_cliente_pais ON cliente (id_pais);
CREATE INDEX ix_sucursal_region ON sucursal (id_region);
CREATE INDEX ix_empleado_sucursal ON empleado (id_sucursal);
CREATE INDEX ix_bicicleta_sucursal ON bicicleta (id_sucursal_actual);
CREATE INDEX ix_bicicleta_estado ON bicicleta (id_estado_bicicleta);
CREATE INDEX ix_historial_est_anterior ON historial_bicicleta (id_estado_anterior);
CREATE INDEX ix_historial_est_nuevo ON historial_bicicleta (id_estado_nuevo);
CREATE INDEX ix_historial_usuario ON historial_bicicleta (id_usuario);
CREATE INDEX ix_reserva_cliente ON reserva (id_cliente);
CREATE INDEX ix_reserva_suc_recogida ON reserva (id_sucursal_recogida);
CREATE INDEX ix_reserva_suc_devolucion ON reserva (id_sucursal_devolucion);
CREATE INDEX ix_reserva_temporada ON reserva (id_temporada);
CREATE INDEX ix_reserva_suc_dev_real ON reserva (id_sucursal_devolucion_real);
CREATE INDEX ix_reserva_usuario_entrega ON reserva (id_usuario_entrega);
CREATE INDEX ix_reserva_usuario_recibe ON reserva (id_usuario_recibe);
CREATE INDEX ix_detalle_bicicleta ON detalle_reserva (id_bicicleta);
CREATE INDEX ix_detalle_tarifa ON detalle_reserva (id_tarifa);
CREATE INDEX ix_pit_tipo ON punto_inspeccion_tipo (id_tipo_bicicleta);
CREATE INDEX ix_revision_usuario ON revision (id_usuario);
CREATE INDEX ix_revision_reserva ON revision (id_reserva);
CREATE INDEX ix_detalle_rev_punto ON detalle_revision (id_punto_inspeccion);
CREATE INDEX ix_orden_bicicleta ON orden_mantenimiento (id_bicicleta);
CREATE INDEX ix_orden_revision ON orden_mantenimiento (id_revision);
CREATE INDEX ix_orden_usuario ON orden_mantenimiento (id_usuario_responsable);
CREATE INDEX ix_refaccion_orden ON refaccion_mantenimiento (id_orden_mantenimiento);
CREATE INDEX ix_cargo_detalle_reserva ON cargo (id_detalle_reserva);
CREATE INDEX ix_cargo_detalle_revision ON cargo (id_detalle_revision);
CREATE INDEX ix_pago_reserva ON pago (id_reserva);
CREATE INDEX ix_pago_concepto ON pago (id_concepto_pago);
CREATE INDEX ix_pago_usuario ON pago (id_usuario);

CREATE UNIQUE INDEX uq_ident_principal ON identificacion_cliente (CASE WHEN es_principal = 'S' THEN id_cliente END);
CREATE UNIQUE INDEX uq_tarifa_vigente ON tarifa (CASE WHEN vigente_hasta IS NULL THEN id_tipo_bicicleta END);
CREATE INDEX ix_bicicleta_busqueda ON bicicleta (id_tipo_bicicleta, id_sucursal_actual, id_estado_bicicleta);
CREATE INDEX ix_historial_bici_fecha ON historial_bicicleta (id_bicicleta, fecha_hora);
CREATE INDEX ix_reserva_fechas ON reserva (inicio_programado, fin_programado);
CREATE INDEX ix_reserva_estado ON reserva (estado);
CREATE INDEX ix_revision_bici_tipo_fecha ON revision (id_bicicleta, tipo_revision, fecha_hora);
CREATE UNIQUE INDEX uq_orden_abierta ON orden_mantenimiento (CASE WHEN fecha_fin IS NULL THEN id_bicicleta END);
CREATE INDEX ix_pago_fecha ON pago (fecha_hora);

COMMENT ON TABLE rol IS 'Catálogo de roles de acceso: CLIENTE, EMPLEADO y ADMINISTRADOR.';
COMMENT ON COLUMN rol.id_rol IS 'Identificador del rol';
COMMENT ON COLUMN rol.nombre IS 'Nombre del rol';
COMMENT ON TABLE usuario IS 'Cuenta de acceso al sistema (supertipo de CLIENTE y EMPLEADO).';
COMMENT ON COLUMN usuario.id_usuario IS 'Identificador del usuario';
COMMENT ON COLUMN usuario.id_rol IS 'Rol del usuario';
COMMENT ON COLUMN usuario.nombres IS 'Nombre(s) de la persona';
COMMENT ON COLUMN usuario.apellidos IS 'Apellidos de la persona';
COMMENT ON COLUMN usuario.correo IS 'Correo electrónico único';
COMMENT ON COLUMN usuario.telefono IS 'Teléfono de contacto';
COMMENT ON COLUMN usuario.password_hash IS 'Hash de contraseña (bcrypt)';
COMMENT ON COLUMN usuario.estado_cuenta IS 'ACTIVA o BLOQUEADA';
COMMENT ON COLUMN usuario.fecha_alta IS 'Fecha y hora de alta';
COMMENT ON COLUMN usuario.ultimo_acceso IS 'Fecha y hora del último inicio de sesión';
COMMENT ON TABLE pais IS 'Catálogo de países.';
COMMENT ON COLUMN pais.id_pais IS 'Identificador del país';
COMMENT ON COLUMN pais.nombre IS 'Nombre del país';
COMMENT ON COLUMN pais.codigo_iso IS 'Código ISO 3166-1 alfa-2';
COMMENT ON TABLE tipo_identificacion IS 'Catálogo de tipos de identificación oficial.';
COMMENT ON COLUMN tipo_identificacion.id_tipo_identificacion IS 'Identificador del tipo';
COMMENT ON COLUMN tipo_identificacion.nombre IS 'Nombre del tipo de identificación';
COMMENT ON TABLE cliente IS 'Subtipo de USUARIO: persona registrada que renta bicicletas.';
COMMENT ON COLUMN cliente.id_cliente IS 'Identificador del cliente';
COMMENT ON COLUMN cliente.id_usuario IS 'Cuenta de usuario asociada';
COMMENT ON COLUMN cliente.fecha_nacimiento IS 'Fecha de nacimiento (RN-01)';
COMMENT ON COLUMN cliente.id_pais IS 'País de origen';
COMMENT ON TABLE contacto_emergencia IS 'Contacto de emergencia de un cliente.';
COMMENT ON COLUMN contacto_emergencia.id_contacto_emergencia IS 'Identificador del contacto';
COMMENT ON COLUMN contacto_emergencia.id_cliente IS 'Cliente titular';
COMMENT ON COLUMN contacto_emergencia.nombre IS 'Nombre del contacto';
COMMENT ON COLUMN contacto_emergencia.apellidos IS 'Apellidos del contacto';
COMMENT ON COLUMN contacto_emergencia.parentesco IS 'Parentesco con el cliente';
COMMENT ON COLUMN contacto_emergencia.telefono IS 'Teléfono del contacto';
COMMENT ON COLUMN contacto_emergencia.correo IS 'Correo opcional del contacto';
COMMENT ON TABLE identificacion_cliente IS 'Identificaciones oficiales de un cliente.';
COMMENT ON COLUMN identificacion_cliente.id_identificacion IS 'Identificador del registro';
COMMENT ON COLUMN identificacion_cliente.id_cliente IS 'Cliente titular';
COMMENT ON COLUMN identificacion_cliente.id_tipo_identificacion IS 'Tipo de identificación';
COMMENT ON COLUMN identificacion_cliente.numero_identificacion IS 'Número del documento';
COMMENT ON COLUMN identificacion_cliente.es_principal IS 'S si es identificación principal';
COMMENT ON TABLE region IS 'Catálogo de regiones o zonas de la ciudad.';
COMMENT ON COLUMN region.id_region IS 'Identificador de la región';
COMMENT ON COLUMN region.nombre IS 'Nombre de la región';
COMMENT ON TABLE sucursal IS 'Sucursal física de renta de bicicletas.';
COMMENT ON COLUMN sucursal.id_sucursal IS 'Identificador de la sucursal';
COMMENT ON COLUMN sucursal.nombre IS 'Nombre de la sucursal';
COMMENT ON COLUMN sucursal.direccion IS 'Calle y número';
COMMENT ON COLUMN sucursal.colonia IS 'Colonia o barrio';
COMMENT ON COLUMN sucursal.telefono IS 'Teléfono de la sucursal';
COMMENT ON COLUMN sucursal.latitud IS 'Latitud';
COMMENT ON COLUMN sucursal.longitud IS 'Longitud';
COMMENT ON COLUMN sucursal.estado IS 'ACTIVA o INACTIVA';
COMMENT ON COLUMN sucursal.id_region IS 'Región a la que pertenece';
COMMENT ON TABLE empleado IS 'Subtipo de USUARIO: personal asignado a una sucursal.';
COMMENT ON COLUMN empleado.id_empleado IS 'Identificador del empleado';
COMMENT ON COLUMN empleado.id_usuario IS 'Cuenta de usuario asociada';
COMMENT ON COLUMN empleado.id_sucursal IS 'Sucursal asignada';
COMMENT ON TABLE horario IS 'Horario de atención por sucursal y día ISO (1..7).';
COMMENT ON COLUMN horario.id_horario IS 'Identificador del horario';
COMMENT ON COLUMN horario.id_sucursal IS 'Sucursal';
COMMENT ON COLUMN horario.dia_semana IS 'Día ISO (1 lunes .. 7 domingo)';
COMMENT ON COLUMN horario.hora_apertura IS 'Hora de apertura HH24:MI';
COMMENT ON COLUMN horario.hora_cierre IS 'Hora de cierre HH24:MI';
COMMENT ON TABLE tipo_bicicleta IS 'Catálogo de tipos de bicicleta y depósito en garantía.';
COMMENT ON COLUMN tipo_bicicleta.id_tipo_bicicleta IS 'Identificador del tipo';
COMMENT ON COLUMN tipo_bicicleta.nombre IS 'Nombre del tipo';
COMMENT ON COLUMN tipo_bicicleta.descripcion IS 'Descripción';
COMMENT ON COLUMN tipo_bicicleta.deposito_garantia IS 'Depósito en garantía MXN';
COMMENT ON COLUMN tipo_bicicleta.edad_recomendada IS 'Edad mínima recomendada';
COMMENT ON COLUMN tipo_bicicleta.estatura_recomendada_cm IS 'Estatura mínima recomendada cm';
COMMENT ON COLUMN tipo_bicicleta.es_electrica IS 'S si requiere fila en BICICLETA_ELECTRICA';
COMMENT ON TABLE estado_bicicleta IS 'Catálogo de los 7 estados de bicicleta (RN-03).';
COMMENT ON COLUMN estado_bicicleta.id_estado_bicicleta IS 'Identificador del estado';
COMMENT ON COLUMN estado_bicicleta.nombre IS 'Nombre del estado';
COMMENT ON COLUMN estado_bicicleta.permite_renta IS 'S si permite reservar';
COMMENT ON TABLE tarifa IS 'Historial de tarifas por tipo de bicicleta (RN-17).';
COMMENT ON COLUMN tarifa.id_tarifa IS 'Identificador de la tarifa';
COMMENT ON COLUMN tarifa.id_tipo_bicicleta IS 'Tipo de bicicleta';
COMMENT ON COLUMN tarifa.precio_hora IS 'Precio base por hora MXN';
COMMENT ON COLUMN tarifa.precio_dia IS 'Precio base por día MXN';
COMMENT ON COLUMN tarifa.vigente_desde IS 'Inicio de vigencia';
COMMENT ON COLUMN tarifa.vigente_hasta IS 'Fin de vigencia (NULL = vigente)';
COMMENT ON TABLE bicicleta IS 'Inventario físico de bicicletas.';
COMMENT ON COLUMN bicicleta.id_bicicleta IS 'Identificador de la bicicleta';
COMMENT ON COLUMN bicicleta.codigo_interno IS 'Código AAA-000';
COMMENT ON COLUMN bicicleta.numero_serie IS 'Número de serie del fabricante';
COMMENT ON COLUMN bicicleta.id_tipo_bicicleta IS 'Tipo de bicicleta';
COMMENT ON COLUMN bicicleta.id_sucursal_actual IS 'Sucursal actual (RN-16)';
COMMENT ON COLUMN bicicleta.id_estado_bicicleta IS 'Estado actual';
COMMENT ON COLUMN bicicleta.marca IS 'Marca';
COMMENT ON COLUMN bicicleta.modelo IS 'Modelo';
COMMENT ON COLUMN bicicleta.rodada IS 'Rodada';
COMMENT ON COLUMN bicicleta.talla_cuadro IS 'Talla del cuadro';
COMMENT ON COLUMN bicicleta.color IS 'Color';
COMMENT ON COLUMN bicicleta.anio IS 'Año del modelo';
COMMENT ON COLUMN bicicleta.fecha_adquisicion IS 'Fecha de adquisición';
COMMENT ON COLUMN bicicleta.costo_adquisicion IS 'Costo de adquisición MXN';
COMMENT ON COLUMN bicicleta.fotografia IS 'Ruta o URL de fotografía';
COMMENT ON TABLE bicicleta_electrica IS 'Subtipo de BICICLETA para unidades eléctricas.';
COMMENT ON COLUMN bicicleta_electrica.id_bicicleta IS 'Identificador de la bicicleta';
COMMENT ON COLUMN bicicleta_electrica.autonomia_km IS 'Autonomía en km';
COMMENT ON COLUMN bicicleta_electrica.capacidad_bateria_wh IS 'Capacidad de batería en Wh';
COMMENT ON TABLE historial_bicicleta IS 'Bitácora de cambios de estado de bicicletas.';
COMMENT ON COLUMN historial_bicicleta.id_historial IS 'Identificador del registro';
COMMENT ON COLUMN historial_bicicleta.id_bicicleta IS 'Bicicleta';
COMMENT ON COLUMN historial_bicicleta.id_estado_anterior IS 'Estado anterior';
COMMENT ON COLUMN historial_bicicleta.id_estado_nuevo IS 'Estado nuevo';
COMMENT ON COLUMN historial_bicicleta.fecha_hora IS 'Fecha y hora del cambio';
COMMENT ON COLUMN historial_bicicleta.motivo IS 'Motivo del cambio';
COMMENT ON COLUMN historial_bicicleta.id_usuario IS 'Usuario responsable';
COMMENT ON TABLE temporada IS 'Temporadas altas con incremento porcentual (RN-07).';
COMMENT ON COLUMN temporada.id_temporada IS 'Identificador de la temporada';
COMMENT ON COLUMN temporada.nombre IS 'Nombre de la temporada';
COMMENT ON COLUMN temporada.fecha_inicio IS 'Inicio de temporada';
COMMENT ON COLUMN temporada.fecha_fin IS 'Fin de temporada';
COMMENT ON COLUMN temporada.porcentaje_incremento IS 'Porcentaje de incremento';
COMMENT ON TABLE reserva IS 'Reservas de bicicletas realizadas por clientes.';
COMMENT ON COLUMN reserva.id_reserva IS 'Identificador de la reserva';
COMMENT ON COLUMN reserva.folio IS 'Folio R-AAAA-NNNN';
COMMENT ON COLUMN reserva.id_cliente IS 'Cliente titular';
COMMENT ON COLUMN reserva.id_sucursal_recogida IS 'Sucursal de recogida';
COMMENT ON COLUMN reserva.id_sucursal_devolucion IS 'Sucursal de devolución programada';
COMMENT ON COLUMN reserva.id_temporada IS 'Temporada aplicada';
COMMENT ON COLUMN reserva.fecha_creacion IS 'Fecha y hora de creación';
COMMENT ON COLUMN reserva.inicio_programado IS 'Inicio programado';
COMMENT ON COLUMN reserva.fin_programado IS 'Fin programado';
COMMENT ON COLUMN reserva.estado IS 'Estado de la reserva';
COMMENT ON COLUMN reserva.total_estimado IS 'Total estimado MXN';
COMMENT ON COLUMN reserva.entrega_real IS 'Fecha y hora real de entrega';
COMMENT ON COLUMN reserva.devolucion_real IS 'Fecha y hora real de devolución';
COMMENT ON COLUMN reserva.id_sucursal_devolucion_real IS 'Sucursal real de devolución';
COMMENT ON COLUMN reserva.id_usuario_entrega IS 'Usuario que entregó';
COMMENT ON COLUMN reserva.id_usuario_recibe IS 'Usuario que recibió';
COMMENT ON TABLE detalle_reserva IS 'Bicicletas incluidas en una reserva con precios históricos (RN-17).';
COMMENT ON COLUMN detalle_reserva.id_detalle_reserva IS 'Identificador del detalle';
COMMENT ON COLUMN detalle_reserva.id_reserva IS 'Reserva';
COMMENT ON COLUMN detalle_reserva.id_bicicleta IS 'Bicicleta';
COMMENT ON COLUMN detalle_reserva.id_tarifa IS 'Tarifa aplicada';
COMMENT ON COLUMN detalle_reserva.precio_hora_aplicado IS 'Precio por hora histórico';
COMMENT ON COLUMN detalle_reserva.precio_dia_aplicado IS 'Precio por día histórico';
COMMENT ON COLUMN detalle_reserva.porcentaje_temporada_aplicado IS 'Porcentaje de temporada histórico';
COMMENT ON COLUMN detalle_reserva.deposito_aplicado IS 'Depósito aplicado histórico';
COMMENT ON COLUMN detalle_reserva.subtotal IS 'Subtotal de renta MXN';
COMMENT ON TABLE punto_inspeccion IS 'Catálogo de puntos del checklist (Anexo C).';
COMMENT ON COLUMN punto_inspeccion.id_punto_inspeccion IS 'Identificador del punto';
COMMENT ON COLUMN punto_inspeccion.nombre IS 'Nombre del punto';
COMMENT ON COLUMN punto_inspeccion.descripcion IS 'Qué se verifica';
COMMENT ON TABLE punto_inspeccion_tipo IS 'Relación N:M entre puntos de inspección y tipos de bicicleta.';
COMMENT ON COLUMN punto_inspeccion_tipo.id_punto_inspeccion IS 'Punto de inspección';
COMMENT ON COLUMN punto_inspeccion_tipo.id_tipo_bicicleta IS 'Tipo de bicicleta';
COMMENT ON TABLE revision IS 'Revisiones de entrega, devolución y periódicas.';
COMMENT ON COLUMN revision.id_revision IS 'Identificador de la revisión';
COMMENT ON COLUMN revision.id_bicicleta IS 'Bicicleta revisada';
COMMENT ON COLUMN revision.id_usuario IS 'Usuario que revisó';
COMMENT ON COLUMN revision.id_reserva IS 'Reserva asociada';
COMMENT ON COLUMN revision.tipo_revision IS 'ENTREGA, DEVOLUCION o PERIODICA';
COMMENT ON COLUMN revision.fecha_hora IS 'Fecha y hora de revisión';
COMMENT ON COLUMN revision.observaciones IS 'Observaciones generales';
COMMENT ON COLUMN revision.resultado_general IS 'CORRECTA, CON_AJUSTES o CON_FALLAS';
COMMENT ON TABLE detalle_revision IS 'Resultado individual de cada punto inspeccionado.';
COMMENT ON COLUMN detalle_revision.id_detalle_revision IS 'Identificador del detalle';
COMMENT ON COLUMN detalle_revision.id_revision IS 'Revisión';
COMMENT ON COLUMN detalle_revision.id_punto_inspeccion IS 'Punto inspeccionado';
COMMENT ON COLUMN detalle_revision.resultado IS 'CORRECTO, REQUIERE_AJUSTE o FALLA';
COMMENT ON COLUMN detalle_revision.comentario IS 'Comentario opcional';
COMMENT ON TABLE orden_mantenimiento IS 'Órdenes de mantenimiento en taller.';
COMMENT ON COLUMN orden_mantenimiento.id_orden_mantenimiento IS 'Identificador de la orden';
COMMENT ON COLUMN orden_mantenimiento.id_bicicleta IS 'Bicicleta';
COMMENT ON COLUMN orden_mantenimiento.id_revision IS 'Revisión origen';
COMMENT ON COLUMN orden_mantenimiento.id_usuario_responsable IS 'Responsable del mantenimiento';
COMMENT ON COLUMN orden_mantenimiento.descripcion_trabajo IS 'Descripción del trabajo';
COMMENT ON COLUMN orden_mantenimiento.costo_mano_obra IS 'Costo mano de obra MXN';
COMMENT ON COLUMN orden_mantenimiento.fecha_inicio IS 'Fecha de inicio';
COMMENT ON COLUMN orden_mantenimiento.fecha_fin IS 'Fecha de término';
COMMENT ON COLUMN orden_mantenimiento.resultado_cierre IS 'DISPONIBLE, FUERA_SERVICIO o BAJA';
COMMENT ON TABLE refaccion_mantenimiento IS 'Refacciones usadas por orden de mantenimiento.';
COMMENT ON COLUMN refaccion_mantenimiento.id_refaccion IS 'Identificador de la refacción';
COMMENT ON COLUMN refaccion_mantenimiento.id_orden_mantenimiento IS 'Orden de mantenimiento';
COMMENT ON COLUMN refaccion_mantenimiento.descripcion IS 'Descripción de la refacción';
COMMENT ON COLUMN refaccion_mantenimiento.cantidad IS 'Cantidad usada';
COMMENT ON COLUMN refaccion_mantenimiento.costo_unitario IS 'Costo unitario MXN';
COMMENT ON TABLE cargo IS 'Cargos por retraso o daño por bicicleta rentada.';
COMMENT ON COLUMN cargo.id_cargo IS 'Identificador del cargo';
COMMENT ON COLUMN cargo.id_detalle_reserva IS 'Detalle de reserva';
COMMENT ON COLUMN cargo.id_detalle_revision IS 'Detalle de revisión asociado a daño';
COMMENT ON COLUMN cargo.tipo IS 'RETRASO o DANO';
COMMENT ON COLUMN cargo.minutos_retraso IS 'Minutos de retraso';
COMMENT ON COLUMN cargo.descripcion IS 'Descripción del cargo';
COMMENT ON COLUMN cargo.monto IS 'Monto MXN';
COMMENT ON COLUMN cargo.fecha_hora IS 'Fecha y hora del cargo';
COMMENT ON TABLE concepto_pago IS 'Catálogo de conceptos de movimiento financiero.';
COMMENT ON COLUMN concepto_pago.id_concepto_pago IS 'Identificador del concepto';
COMMENT ON COLUMN concepto_pago.nombre IS 'Nombre del concepto';
COMMENT ON COLUMN concepto_pago.es_ingreso IS 'S entrada, N salida';
COMMENT ON COLUMN concepto_pago.afecta_ingresos IS 'S cuenta como ingreso neto, N depósito o informativo';
COMMENT ON TABLE pago IS 'Movimientos de pago simulados por reserva.';
COMMENT ON COLUMN pago.id_pago IS 'Identificador del pago';
COMMENT ON COLUMN pago.id_reserva IS 'Reserva';
COMMENT ON COLUMN pago.id_concepto_pago IS 'Concepto del movimiento';
COMMENT ON COLUMN pago.id_usuario IS 'Usuario que registró el pago';
COMMENT ON COLUMN pago.fecha_hora IS 'Fecha y hora del movimiento';
COMMENT ON COLUMN pago.monto IS 'Monto MXN';
COMMENT ON COLUMN pago.metodo IS 'EFECTIVO, TARJETA o TRANSFERENCIA';
COMMENT ON COLUMN pago.ultimos4_tarjeta IS 'Últimos 4 dígitos simulados';
COMMENT ON COLUMN pago.referencia IS 'Referencia del movimiento';