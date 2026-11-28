SET DEFINE OFF
ALTER SESSION SET TIME_ZONE = 'America/Mexico_City';

CREATE OR REPLACE PACKAGE pkg_contexto AS
  PROCEDURE set_contexto(p_id_usuario IN NUMBER, p_motivo IN VARCHAR2);
  FUNCTION get_id_usuario RETURN NUMBER;
  FUNCTION get_motivo RETURN VARCHAR2;
  PROCEDURE limpiar;
END pkg_contexto;
/

CREATE OR REPLACE PACKAGE BODY pkg_contexto AS
  g_id_usuario NUMBER(10);
  g_motivo     VARCHAR2(300);

  PROCEDURE set_contexto(p_id_usuario IN NUMBER, p_motivo IN VARCHAR2) IS
  BEGIN
    g_id_usuario := p_id_usuario;
    g_motivo     := p_motivo;
  END set_contexto;

  FUNCTION get_id_usuario RETURN NUMBER IS
  BEGIN
    RETURN g_id_usuario;
  END get_id_usuario;

  FUNCTION get_motivo RETURN VARCHAR2 IS
  BEGIN
    RETURN g_motivo;
  END get_motivo;

  PROCEDURE limpiar IS
  BEGIN
    g_id_usuario := NULL;
    g_motivo     := NULL;
  END limpiar;
END pkg_contexto;
/

CREATE OR REPLACE FUNCTION fn_id_temporada(p_fecha IN DATE) RETURN NUMBER IS
  v_id_temporada NUMBER(10);
BEGIN
  SELECT id_temporada
    INTO v_id_temporada
    FROM temporada
   WHERE TRUNC(p_fecha) BETWEEN fecha_inicio AND fecha_fin
   ORDER BY porcentaje_incremento DESC
   FETCH FIRST 1 ROW ONLY;
  RETURN v_id_temporada;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    RETURN NULL;
END fn_id_temporada;
/

CREATE OR REPLACE FUNCTION fn_id_tarifa_vigente(
  p_id_tipo IN NUMBER,
  p_fecha   IN DATE DEFAULT CURRENT_DATE
) RETURN NUMBER IS
  v_id_tarifa NUMBER(10);
BEGIN
  SELECT id_tarifa
    INTO v_id_tarifa
    FROM tarifa
   WHERE id_tipo_bicicleta = p_id_tipo
     AND TRUNC(p_fecha) >= vigente_desde
     AND (vigente_hasta IS NULL OR TRUNC(p_fecha) <= vigente_hasta)
   ORDER BY vigente_desde DESC
   FETCH FIRST 1 ROW ONLY;
  RETURN v_id_tarifa;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    SELECT id_tarifa
      INTO v_id_tarifa
      FROM tarifa
     WHERE id_tipo_bicicleta = p_id_tipo
       AND vigente_hasta IS NULL
     FETCH FIRST 1 ROW ONLY;
    RETURN v_id_tarifa;
END fn_id_tarifa_vigente;
/

CREATE OR REPLACE FUNCTION fn_dentro_horario(
  p_id_sucursal IN NUMBER,
  p_fecha_hora  IN DATE
) RETURN CHAR IS
  v_dia   NUMBER(1);
  v_hora  VARCHAR2(5);
  v_count NUMBER(1);
BEGIN
  v_dia  := TRUNC(p_fecha_hora) - TRUNC(p_fecha_hora, 'IW') + 1;
  v_hora := TO_CHAR(p_fecha_hora, 'HH24:MI');

  SELECT COUNT(*)
    INTO v_count
    FROM horario
   WHERE id_sucursal = p_id_sucursal
     AND dia_semana  = v_dia
     AND v_hora BETWEEN hora_apertura AND hora_cierre;

  IF v_count > 0 THEN
    RETURN 'S';
  END IF;
  RETURN 'N';
END fn_dentro_horario;
/

CREATE OR REPLACE FUNCTION fn_calcular_costo(
  p_id_tipo IN NUMBER,
  p_inicio  IN DATE,
  p_fin     IN DATE
) RETURN NUMBER IS
  v_id_tarifa   NUMBER(10);
  v_precio_hora NUMBER(8,2);
  v_precio_dia  NUMBER(8,2);
  v_id_temp     NUMBER(10);
  v_pct_temp    NUMBER(5,2) := 0;
  v_total_min   NUMBER;
  v_dias        NUMBER;
  v_rem_min     NUMBER;
  v_horas       NUMBER;
  v_frac_min    NUMBER;
  v_costo_horas NUMBER(10,2);
  v_base        NUMBER(10,2);
BEGIN
  IF p_fin <= p_inicio THEN
    RAISE_APPLICATION_ERROR(-20004, 'La fecha de fin debe ser posterior a la fecha de inicio.');
  END IF;

  v_id_tarifa := fn_id_tarifa_vigente(p_id_tipo, p_inicio);

  SELECT precio_hora, precio_dia
    INTO v_precio_hora, v_precio_dia
    FROM tarifa
   WHERE id_tarifa = v_id_tarifa;

  v_total_min := ROUND((p_fin - p_inicio) * 1440);
  v_dias      := FLOOR(v_total_min / 1440);
  v_rem_min   := MOD(v_total_min, 1440);
  v_horas     := FLOOR(v_rem_min / 60);
  v_frac_min  := MOD(v_rem_min, 60);

  IF v_frac_min > 15 THEN
    v_horas := v_horas + 1;
  END IF;

  IF v_dias = 0 AND v_horas = 0 THEN
    v_horas := 1;
  END IF;

  v_costo_horas := LEAST(v_horas * v_precio_hora, v_precio_dia);
  v_base        := (v_dias * v_precio_dia) + v_costo_horas;

  v_id_temp := fn_id_temporada(p_inicio);
  IF v_id_temp IS NOT NULL THEN
    SELECT porcentaje_incremento
      INTO v_pct_temp
      FROM temporada
     WHERE id_temporada = v_id_temp;
  END IF;

  RETURN ROUND(v_base * (1 + v_pct_temp / 100), 2);
END fn_calcular_costo;
/

CREATE OR REPLACE FUNCTION fn_calcular_recargo(
  p_precio_hora     IN NUMBER,
  p_minutos_retraso IN NUMBER
) RETURN NUMBER IS
  v_horas NUMBER;
BEGIN
  IF p_minutos_retraso IS NULL OR p_minutos_retraso <= 15 THEN
    RETURN 0;
  END IF;
  v_horas := CEIL(p_minutos_retraso / 60);
  RETURN ROUND(v_horas * p_precio_hora * 1.5, 2);
END fn_calcular_recargo;
/

CREATE OR REPLACE TRIGGER trg_bicicleta_historial
AFTER UPDATE OF id_estado_bicicleta ON bicicleta
FOR EACH ROW
WHEN (OLD.id_estado_bicicleta <> NEW.id_estado_bicicleta)
BEGIN
  INSERT INTO historial_bicicleta (
    id_bicicleta,
    id_estado_anterior,
    id_estado_nuevo,
    fecha_hora,
    motivo,
    id_usuario
  ) VALUES (
    :NEW.id_bicicleta,
    :OLD.id_estado_bicicleta,
    :NEW.id_estado_bicicleta,
    CURRENT_DATE,
    NVL(pkg_contexto.get_motivo, 'Cambio de estado'),
    pkg_contexto.get_id_usuario
  );
END;
/

CREATE OR REPLACE TRIGGER trg_detalle_rev_falla
AFTER INSERT OR UPDATE OF resultado ON detalle_revision
FOR EACH ROW
WHEN (NEW.resultado = 'FALLA')
DECLARE
  v_id_bicicleta NUMBER(10);
  v_id_usuario   NUMBER(10);
  v_id_est_mant  NUMBER(10);
BEGIN
  SELECT id_bicicleta, id_usuario
    INTO v_id_bicicleta, v_id_usuario
    FROM revision
   WHERE id_revision = :NEW.id_revision;

  SELECT id_estado_bicicleta
    INTO v_id_est_mant
    FROM estado_bicicleta
   WHERE nombre = 'EN_MANTENIMIENTO';

  UPDATE revision
     SET resultado_general = 'CON_FALLAS'
   WHERE id_revision = :NEW.id_revision
     AND resultado_general <> 'CON_FALLAS';

  pkg_contexto.set_contexto(
    v_id_usuario,
    'Falla en revisión #' || :NEW.id_revision || ' (punto #' || :NEW.id_punto_inspeccion || ')'
  );

  UPDATE bicicleta
     SET id_estado_bicicleta = v_id_est_mant
   WHERE id_bicicleta = v_id_bicicleta
     AND id_estado_bicicleta <> v_id_est_mant;

  pkg_contexto.limpiar;
END;
/

CREATE OR REPLACE VIEW v_inventario_actual AS
SELECT b.id_bicicleta,
       b.codigo_interno,
       b.numero_serie,
       tb.id_tipo_bicicleta,
       tb.nombre AS tipo_bicicleta,
       tb.es_electrica,
       tb.deposito_garantia,
       t.precio_hora,
       t.precio_dia,
       eb.nombre AS estado,
       eb.permite_renta,
       s.id_sucursal,
       s.nombre AS sucursal_actual,
       b.marca,
       b.modelo,
       b.rodada,
       b.talla_cuadro,
       b.color,
       b.anio,
       be.autonomia_km,
       be.capacidad_bateria_wh,
       (SELECT MAX(r.fecha_hora)
          FROM revision r
         WHERE r.id_bicicleta = b.id_bicicleta) AS ultima_revision,
       (SELECT MAX(r.fecha_hora)
          FROM revision r
         WHERE r.id_bicicleta = b.id_bicicleta
           AND r.tipo_revision = 'PERIODICA') AS ultima_revision_periodica
  FROM bicicleta b
  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
  LEFT JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
  LEFT JOIN bicicleta_electrica be ON be.id_bicicleta = b.id_bicicleta;

CREATE OR REPLACE VIEW v_resumen_reservas AS
SELECT r.id_reserva,
       r.folio,
       r.estado,
       r.fecha_creacion,
       r.inicio_programado,
       r.fin_programado,
       r.entrega_real,
       r.devolucion_real,
       u.nombres || ' ' || u.apellidos AS cliente,
       u.correo AS correo_cliente,
       sr.nombre AS sucursal_recogida,
       sd.nombre AS sucursal_devolucion,
       sdr.nombre AS sucursal_devolucion_real,
       te.nombre AS temporada,
       r.total_estimado,
       (SELECT COUNT(*)
          FROM detalle_reserva dr
         WHERE dr.id_reserva = r.id_reserva) AS num_bicicletas,
       NVL((SELECT SUM(c.monto)
              FROM detalle_reserva dr
              JOIN cargo c ON c.id_detalle_reserva = dr.id_detalle_reserva
             WHERE dr.id_reserva = r.id_reserva), 0) AS total_cargos,
       NVL((SELECT SUM(CASE WHEN cp.es_ingreso = 'S' THEN p.monto ELSE -p.monto END)
              FROM pago p
              JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
             WHERE p.id_reserva = r.id_reserva
               AND cp.afecta_ingresos = 'S'), 0) AS ingreso_neto
  FROM reserva r
  JOIN cliente cl ON cl.id_cliente = r.id_cliente
  JOIN usuario u ON u.id_usuario = cl.id_usuario
  JOIN sucursal sr ON sr.id_sucursal = r.id_sucursal_recogida
  JOIN sucursal sd ON sd.id_sucursal = r.id_sucursal_devolucion
  LEFT JOIN sucursal sdr ON sdr.id_sucursal = r.id_sucursal_devolucion_real
  LEFT JOIN temporada te ON te.id_temporada = r.id_temporada;

CREATE OR REPLACE VIEW v_alerta_revision_periodica AS
SELECT b.id_bicicleta,
       b.codigo_interno,
       tb.nombre AS tipo_bicicleta,
       s.nombre AS sucursal_actual,
       eb.nombre AS estado,
       MAX(r.fecha_hora) AS ultima_revision_periodica,
       TRUNC(CURRENT_DATE - NVL(MAX(r.fecha_hora), b.fecha_adquisicion)) AS dias_sin_revision
  FROM bicicleta b
  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
  LEFT JOIN revision r ON r.id_bicicleta = b.id_bicicleta AND r.tipo_revision = 'PERIODICA'
 WHERE eb.nombre NOT IN ('FUERA_DE_SERVICIO', 'DADA_DE_BAJA')
 GROUP BY b.id_bicicleta, b.codigo_interno, tb.nombre, s.nombre, eb.nombre, b.fecha_adquisicion
HAVING TRUNC(CURRENT_DATE - NVL(MAX(r.fecha_hora), b.fecha_adquisicion)) > 15;

CREATE OR REPLACE PROCEDURE sp_crear_reserva(
  p_id_cliente        IN  NUMBER,
  p_id_suc_recogida   IN  NUMBER,
  p_id_suc_devolucion IN  NUMBER,
  p_inicio            IN  DATE,
  p_fin               IN  DATE,
  p_ids_bicicletas    IN  VARCHAR2,
  p_folio             OUT VARCHAR2,
  p_id_reserva        OUT NUMBER
) IS
  v_estado_cta     VARCHAR2(10);
  v_fecha_nac      DATE;
  v_est_suc_rec    VARCHAR2(10);
  v_est_suc_dev    VARCHAR2(10);
  v_duracion_min   NUMBER;
  v_id_temporada   NUMBER(10);
  v_pct_temp       NUMBER(5,2) := 0;
  v_total_estimado NUMBER(10,2) := 0;
  v_cnt_bicis      NUMBER := 0;
  v_id_tipo        NUMBER(10);
  v_id_suc_actual  NUMBER(10);
  v_permite_renta  CHAR(1);
  v_est_bici_nom   VARCHAR2(30);
  v_traslapes      NUMBER;
  v_id_tarifa      NUMBER(10);
  v_precio_hora    NUMBER(8,2);
  v_precio_dia     NUMBER(8,2);
  v_deposito       NUMBER(8,2);
  v_subtotal       NUMBER(10,2);
  v_id_est_res     NUMBER(10);
  v_id_usuario_cli NUMBER(10);
BEGIN
  SAVEPOINT sp_ini_crear_reserva;

  BEGIN
    SELECT u.id_usuario, u.estado_cuenta, c.fecha_nacimiento
      INTO v_id_usuario_cli, v_estado_cta, v_fecha_nac
      FROM cliente c
      JOIN usuario u ON u.id_usuario = c.id_usuario
     WHERE c.id_cliente = p_id_cliente;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE_APPLICATION_ERROR(-20001, 'El cliente especificado no existe.');
  END;

  IF v_estado_cta <> 'ACTIVA' THEN
    RAISE_APPLICATION_ERROR(-20001, 'La cuenta del cliente se encuentra bloqueada.');
  END IF;

  IF MONTHS_BETWEEN(CURRENT_DATE, v_fecha_nac) < 216 THEN
    RAISE_APPLICATION_ERROR(-20001, 'El titular de la reserva debe ser mayor de 18 años.');
  END IF;

  v_duracion_min := ROUND((p_fin - p_inicio) * 1440);
  IF v_duracion_min < 60 THEN
    RAISE_APPLICATION_ERROR(-20004, 'La duración mínima de renta es de 1 hora.');
  END IF;
  IF v_duracion_min > 10080 THEN
    RAISE_APPLICATION_ERROR(-20004, 'La duración máxima de renta es de 7 días.');
  END IF;
  IF p_inicio > CURRENT_DATE + 60 THEN
    RAISE_APPLICATION_ERROR(-20004, 'La anticipación máxima para reservar es de 60 días.');
  END IF;

  BEGIN
    SELECT estado INTO v_est_suc_rec FROM sucursal WHERE id_sucursal = p_id_suc_recogida;
    SELECT estado INTO v_est_suc_dev FROM sucursal WHERE id_sucursal = p_id_suc_devolucion;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      RAISE_APPLICATION_ERROR(-20005, 'Sucursal de recogida o devolución no válida.');
  END;

  IF v_est_suc_rec <> 'ACTIVA' OR v_est_suc_dev <> 'ACTIVA' THEN
    RAISE_APPLICATION_ERROR(-20005, 'Las sucursales seleccionadas deben estar activas.');
  END IF;

  IF fn_dentro_horario(p_id_suc_recogida, p_inicio) = 'N' THEN
    RAISE_APPLICATION_ERROR(-20005, 'La hora de recogida está fuera del horario de la sucursal.');
  END IF;

  IF fn_dentro_horario(p_id_suc_devolucion, p_fin) = 'N' THEN
    RAISE_APPLICATION_ERROR(-20005, 'La hora de devolución está fuera del horario de la sucursal.');
  END IF;

  IF p_ids_bicicletas IS NULL OR TRIM(p_ids_bicicletas) IS NULL THEN
    RAISE_APPLICATION_ERROR(-20006, 'Debe seleccionar entre 1 y 5 bicicletas.');
  END IF;

  v_id_temporada := fn_id_temporada(p_inicio);
  IF v_id_temporada IS NOT NULL THEN
    SELECT porcentaje_incremento INTO v_pct_temp FROM temporada WHERE id_temporada = v_id_temporada;
  END IF;

  SELECT id_estado_bicicleta INTO v_id_est_res FROM estado_bicicleta WHERE nombre = 'RESERVADA';

  p_folio := 'R-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || LPAD(seq_folio_reserva.NEXTVAL, 4, '0');

  INSERT INTO reserva (
    folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion,
    id_temporada, fecha_creacion, inicio_programado, fin_programado,
    estado, total_estimado
  ) VALUES (
    p_folio, p_id_cliente, p_id_suc_recogida, p_id_suc_devolucion,
    v_id_temporada, CURRENT_DATE, p_inicio, p_fin,
    'PENDIENTE_PAGO', 0
  ) RETURNING id_reserva INTO p_id_reserva;

  FOR r_bici IN (
    SELECT TO_NUMBER(TRIM(REGEXP_SUBSTR(p_ids_bicicletas, '[^,]+', 1, LEVEL))) AS id_bicicleta
      FROM dual
    CONNECT BY REGEXP_SUBSTR(p_ids_bicicletas, '[^,]+', 1, LEVEL) IS NOT NULL
  ) LOOP
    v_cnt_bicis := v_cnt_bicis + 1;
    IF v_cnt_bicis > 5 THEN
      RAISE_APPLICATION_ERROR(-20006, 'Una reserva puede incluir como máximo 5 bicicletas.');
    END IF;

    BEGIN
      SELECT b.id_tipo_bicicleta, b.id_sucursal_actual, eb.permite_renta, eb.nombre, tb.deposito_garantia
        INTO v_id_tipo, v_id_suc_actual, v_permite_renta, v_est_bici_nom, v_deposito
        FROM bicicleta b
        JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
       WHERE b.id_bicicleta = r_bici.id_bicicleta
         FOR UPDATE OF b.id_estado_bicicleta;
    EXCEPTION
      WHEN NO_DATA_FOUND THEN
        RAISE_APPLICATION_ERROR(-20003, 'La bicicleta #' || r_bici.id_bicicleta || ' no existe.');
    END;

    IF v_permite_renta <> 'S' THEN
      RAISE_APPLICATION_ERROR(-20003, 'La bicicleta #' || r_bici.id_bicicleta || ' no puede rentarse en estado ' || v_est_bici_nom || '.');
    END IF;

    IF v_id_suc_actual <> p_id_suc_recogida THEN
      RAISE_APPLICATION_ERROR(-20003, 'La bicicleta #' || r_bici.id_bicicleta || ' no se encuentra en la sucursal de recogida.');
    END IF;

    SELECT COUNT(*)
      INTO v_traslapes
      FROM detalle_reserva dr
      JOIN reserva r ON r.id_reserva = dr.id_reserva
     WHERE dr.id_bicicleta = r_bici.id_bicicleta
       AND r.id_reserva <> p_id_reserva
       AND r.estado IN ('PENDIENTE_PAGO','CONFIRMADA','EN_CURSO')
       AND r.inicio_programado < p_fin
       AND r.fin_programado    > p_inicio;

    IF v_traslapes > 0 THEN
      RAISE_APPLICATION_ERROR(-20002, 'La bicicleta #' || r_bici.id_bicicleta || ' ya tiene una reserva traslapada en ese horario.');
    END IF;

    v_id_tarifa := fn_id_tarifa_vigente(v_id_tipo, p_inicio);
    SELECT precio_hora, precio_dia INTO v_precio_hora, v_precio_dia FROM tarifa WHERE id_tarifa = v_id_tarifa;
    v_subtotal := fn_calcular_costo(v_id_tipo, p_inicio, p_fin);

    INSERT INTO detalle_reserva (
      id_reserva, id_bicicleta, id_tarifa,
      precio_hora_aplicado, precio_dia_aplicado,
      porcentaje_temporada_aplicado, deposito_aplicado, subtotal
    ) VALUES (
      p_id_reserva, r_bici.id_bicicleta, v_id_tarifa,
      v_precio_hora, v_precio_dia,
      v_pct_temp, v_deposito, v_subtotal
    );

    v_total_estimado := v_total_estimado + v_subtotal;

    IF v_est_bici_nom = 'DISPONIBLE' THEN
      pkg_contexto.set_contexto(v_id_usuario_cli, 'Reserva ' || p_folio);
      UPDATE bicicleta SET id_estado_bicicleta = v_id_est_res WHERE id_bicicleta = r_bici.id_bicicleta;
      pkg_contexto.limpiar;
    END IF;
  END LOOP;

  IF v_cnt_bicis = 0 THEN
    RAISE_APPLICATION_ERROR(-20006, 'Debe seleccionar al menos una bicicleta.');
  END IF;

  UPDATE reserva SET total_estimado = v_total_estimado WHERE id_reserva = p_id_reserva;
EXCEPTION
  WHEN DUP_VAL_ON_INDEX THEN
    ROLLBACK TO sp_ini_crear_reserva;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20007, 'No se puede repetir la misma bicicleta dentro de la misma reserva.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_crear_reserva;
    pkg_contexto.limpiar;
    RAISE;
END sp_crear_reserva;
/

CREATE OR REPLACE PROCEDURE sp_registrar_anticipo(
  p_id_reserva IN NUMBER,
  p_metodo     IN VARCHAR2,
  p_ultimos4   IN CHAR     DEFAULT NULL,
  p_referencia IN VARCHAR2 DEFAULT NULL,
  p_id_usuario IN NUMBER   DEFAULT NULL
) IS
  v_estado         VARCHAR2(20);
  v_total_estimado NUMBER(10,2);
  v_anticipo       NUMBER(10,2);
  v_id_concepto    NUMBER(10);
BEGIN
  SAVEPOINT sp_ini_anticipo;

  SELECT estado, total_estimado
    INTO v_estado, v_total_estimado
    FROM reserva
   WHERE id_reserva = p_id_reserva
     FOR UPDATE;

  IF v_estado <> 'PENDIENTE_PAGO' THEN
    RAISE_APPLICATION_ERROR(-20008, 'Solo se puede pagar anticipo en reservas PENDIENTE_PAGO.');
  END IF;

  v_anticipo := ROUND(v_total_estimado * 0.30, 2);

  SELECT id_concepto_pago INTO v_id_concepto FROM concepto_pago WHERE nombre = 'ANTICIPO';

  INSERT INTO pago (
    id_reserva, id_concepto_pago, id_usuario, fecha_hora,
    monto, metodo, ultimos4_tarjeta, referencia
  ) VALUES (
    p_id_reserva, v_id_concepto, p_id_usuario, CURRENT_DATE,
    v_anticipo, p_metodo, p_ultimos4, p_referencia
  );

  UPDATE reserva SET estado = 'CONFIRMADA' WHERE id_reserva = p_id_reserva;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    ROLLBACK TO sp_ini_anticipo;
    RAISE_APPLICATION_ERROR(-20008, 'La reserva indicada no existe.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_anticipo;
    RAISE;
END sp_registrar_anticipo;
/

CREATE OR REPLACE PROCEDURE sp_cancelar_reserva(
  p_id_reserva      IN  NUMBER,
  p_id_usuario      IN  NUMBER DEFAULT NULL,
  p_monto_reembolso OUT NUMBER,
  p_monto_retenido  OUT NUMBER
) IS
  v_estado         VARCHAR2(20);
  v_inicio         DATE;
  v_folio          VARCHAR2(20);
  v_anticipo       NUMBER(10,2) := 0;
  v_metodo         VARCHAR2(15) := 'TRANSFERENCIA';
  v_id_conc_reemb  NUMBER(10);
  v_id_conc_penal  NUMBER(10);
  v_id_est_disp    NUMBER(10);
  v_otras_reservas NUMBER;
BEGIN
  SAVEPOINT sp_ini_cancelar;

  SELECT estado, inicio_programado, folio
    INTO v_estado, v_inicio, v_folio
    FROM reserva
   WHERE id_reserva = p_id_reserva
     FOR UPDATE;

  IF v_estado NOT IN ('PENDIENTE_PAGO','CONFIRMADA') THEN
    RAISE_APPLICATION_ERROR(-20010, 'Solo pueden cancelarse reservas en estado PENDIENTE_PAGO o CONFIRMADA.');
  END IF;

  SELECT NVL(SUM(p.monto), 0), NVL(MAX(p.metodo), 'TRANSFERENCIA')
    INTO v_anticipo, v_metodo
    FROM pago p
    JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
   WHERE p.id_reserva = p_id_reserva
     AND cp.nombre = 'ANTICIPO';

  IF v_anticipo > 0 THEN
    IF (v_inicio - CURRENT_DATE) * 24 >= 24 THEN
      p_monto_reembolso := v_anticipo;
      p_monto_retenido  := 0;
    ELSE
      p_monto_reembolso := ROUND(v_anticipo * 0.50, 2);
      p_monto_retenido  := v_anticipo - p_monto_reembolso;
    END IF;

    SELECT id_concepto_pago INTO v_id_conc_reemb FROM concepto_pago WHERE nombre = 'REEMBOLSO_ANTICIPO';
    SELECT id_concepto_pago INTO v_id_conc_penal FROM concepto_pago WHERE nombre = 'PENALIZACION_CANCELACION';

    IF p_monto_reembolso > 0 THEN
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
      VALUES (p_id_reserva, v_id_conc_reemb, p_id_usuario, CURRENT_DATE, p_monto_reembolso, v_metodo, 'Reembolso por cancelación ' || v_folio);
    END IF;

    IF p_monto_retenido > 0 THEN
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
      VALUES (p_id_reserva, v_id_conc_penal, p_id_usuario, CURRENT_DATE, p_monto_retenido, v_metodo, 'Retención por cancelación <24h ' || v_folio);
    END IF;
  ELSE
    p_monto_reembolso := 0;
    p_monto_retenido  := 0;
  END IF;

  UPDATE reserva SET estado = 'CANCELADA' WHERE id_reserva = p_id_reserva;

  SELECT id_estado_bicicleta INTO v_id_est_disp FROM estado_bicicleta WHERE nombre = 'DISPONIBLE';

  FOR r_bici IN (SELECT id_bicicleta FROM detalle_reserva WHERE id_reserva = p_id_reserva) LOOP
    SELECT COUNT(*)
      INTO v_otras_reservas
      FROM detalle_reserva dr
      JOIN reserva r ON r.id_reserva = dr.id_reserva
     WHERE dr.id_bicicleta = r_bici.id_bicicleta
       AND r.id_reserva <> p_id_reserva
       AND r.estado IN ('PENDIENTE_PAGO','CONFIRMADA','EN_CURSO');

    IF v_otras_reservas = 0 THEN
      pkg_contexto.set_contexto(p_id_usuario, 'Liberada por cancelación ' || v_folio);
      UPDATE bicicleta
         SET id_estado_bicicleta = v_id_est_disp
       WHERE id_bicicleta = r_bici.id_bicicleta
         AND id_estado_bicicleta = (SELECT id_estado_bicicleta FROM estado_bicicleta WHERE nombre = 'RESERVADA');
      pkg_contexto.limpiar;
    END IF;
  END LOOP;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    ROLLBACK TO sp_ini_cancelar;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20010, 'La reserva indicada no existe.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_cancelar;
    pkg_contexto.limpiar;
    RAISE;
END sp_cancelar_reserva;
/

CREATE OR REPLACE PROCEDURE sp_registrar_entrega(
  p_id_reserva     IN NUMBER,
  p_id_usuario     IN NUMBER,
  p_metodo_saldo   IN VARCHAR2,
  p_metodo_dep     IN VARCHAR2,
  p_ultimos4_saldo IN CHAR DEFAULT NULL,
  p_ultimos4_dep   IN CHAR DEFAULT NULL
) IS
  v_estado         VARCHAR2(20);
  v_folio          VARCHAR2(20);
  v_total_estimado NUMBER(10,2);
  v_anticipo       NUMBER(10,2);
  v_saldo          NUMBER(10,2);
  v_deposito_total NUMBER(10,2);
  v_sin_revision   NUMBER;
  v_id_conc_saldo  NUMBER(10);
  v_id_conc_dep    NUMBER(10);
  v_id_est_renta   NUMBER(10);
BEGIN
  SAVEPOINT sp_ini_entrega;

  SELECT estado, folio, total_estimado
    INTO v_estado, v_folio, v_total_estimado
    FROM reserva
   WHERE id_reserva = p_id_reserva
     FOR UPDATE;

  IF v_estado <> 'CONFIRMADA' THEN
    RAISE_APPLICATION_ERROR(-20013, 'Solo pueden entregarse reservas en estado CONFIRMADA.');
  END IF;

  SELECT COUNT(*)
    INTO v_sin_revision
    FROM detalle_reserva dr
   WHERE dr.id_reserva = p_id_reserva
     AND NOT EXISTS (
       SELECT 1
         FROM revision rev
        WHERE rev.id_reserva = dr.id_reserva
          AND rev.id_bicicleta = dr.id_bicicleta
          AND rev.tipo_revision = 'ENTREGA'
          AND rev.resultado_general <> 'CON_FALLAS'
     );

  IF v_sin_revision > 0 THEN
    RAISE_APPLICATION_ERROR(-20013, 'Todas las bicicletas deben aprobar la revisión de entrega antes de pasar a EN_RENTA.');
  END IF;

  SELECT NVL(SUM(p.monto), 0)
    INTO v_anticipo
    FROM pago p
    JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
   WHERE p.id_reserva = p_id_reserva
     AND cp.nombre = 'ANTICIPO';

  v_saldo := GREATEST(v_total_estimado - v_anticipo, 0);

  SELECT NVL(SUM(deposito_aplicado), 0)
    INTO v_deposito_total
    FROM detalle_reserva
   WHERE id_reserva = p_id_reserva;

  SELECT id_concepto_pago INTO v_id_conc_saldo FROM concepto_pago WHERE nombre = 'SALDO_RENTA';
  SELECT id_concepto_pago INTO v_id_conc_dep   FROM concepto_pago WHERE nombre = 'DEPOSITO';
  SELECT id_estado_bicicleta INTO v_id_est_renta FROM estado_bicicleta WHERE nombre = 'EN_RENTA';

  IF v_saldo > 0 THEN
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
    VALUES (p_id_reserva, v_id_conc_saldo, p_id_usuario, CURRENT_DATE, v_saldo, p_metodo_saldo, p_ultimos4_saldo, 'Saldo de renta ' || v_folio);
  END IF;

  IF v_deposito_total > 0 THEN
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
    VALUES (p_id_reserva, v_id_conc_dep, p_id_usuario, CURRENT_DATE, v_deposito_total, p_metodo_dep, p_ultimos4_dep, 'Depósito garantía ' || v_folio);
  END IF;

  UPDATE reserva
     SET estado = 'EN_CURSO',
         entrega_real = CURRENT_DATE,
         id_usuario_entrega = p_id_usuario
   WHERE id_reserva = p_id_reserva;

  pkg_contexto.set_contexto(p_id_usuario, 'Entrega de reserva ' || v_folio);
  UPDATE bicicleta
     SET id_estado_bicicleta = v_id_est_renta
   WHERE id_bicicleta IN (SELECT id_bicicleta FROM detalle_reserva WHERE id_reserva = p_id_reserva);
  pkg_contexto.limpiar;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    ROLLBACK TO sp_ini_entrega;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20013, 'La reserva indicada no existe.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_entrega;
    pkg_contexto.limpiar;
    RAISE;
END sp_registrar_entrega;
/

CREATE OR REPLACE PROCEDURE sp_registrar_cargo_dano(
  p_id_detalle_reserva  IN NUMBER,
  p_id_detalle_revision IN NUMBER,
  p_descripcion         IN VARCHAR2,
  p_monto               IN NUMBER
) IS
BEGIN
  IF p_monto < 0 THEN
    RAISE_APPLICATION_ERROR(-20015, 'El monto del cargo por daño no puede ser negativo.');
  END IF;

  INSERT INTO cargo (
    id_detalle_reserva, id_detalle_revision, tipo,
    minutos_retraso, descripcion, monto, fecha_hora
  ) VALUES (
    p_id_detalle_reserva, p_id_detalle_revision, 'DANO',
    NULL, p_descripcion, p_monto, CURRENT_DATE
  );
END sp_registrar_cargo_dano;
/

CREATE OR REPLACE PROCEDURE sp_registrar_devolucion(
  p_id_reserva           IN NUMBER,
  p_id_sucursal_dev_real IN NUMBER,
  p_id_usuario           IN NUMBER,
  p_metodo_liquidacion   IN VARCHAR2 DEFAULT 'EFECTIVO',
  p_devolucion_real      IN DATE     DEFAULT CURRENT_DATE
) IS
  v_estado          VARCHAR2(20);
  v_folio           VARCHAR2(20);
  v_fin_prog        DATE;
  v_sin_revision    NUMBER;
  v_min_retraso     NUMBER;
  v_recargo_bici    NUMBER(10,2);
  v_total_retraso   NUMBER(10,2) := 0;
  v_total_dano      NUMBER(10,2) := 0;
  v_deposito_total  NUMBER(10,2) := 0;
  v_devolucion_dep  NUMBER(10,2) := 0;
  v_id_conc_retraso NUMBER(10);
  v_id_conc_dano    NUMBER(10);
  v_id_conc_devdep  NUMBER(10);
  v_id_est_disp     NUMBER(10);
  v_id_est_mant     NUMBER(10);
  v_res_rev         VARCHAR2(15);
BEGIN
  SAVEPOINT sp_ini_devolucion;

  SELECT estado, folio, fin_programado
    INTO v_estado, v_folio, v_fin_prog
    FROM reserva
   WHERE id_reserva = p_id_reserva
     FOR UPDATE;

  IF v_estado <> 'EN_CURSO' THEN
    RAISE_APPLICATION_ERROR(-20016, 'Solo pueden devolverse reservas en estado EN_CURSO.');
  END IF;

  SELECT COUNT(*)
    INTO v_sin_revision
    FROM detalle_reserva dr
   WHERE dr.id_reserva = p_id_reserva
     AND NOT EXISTS (
       SELECT 1
         FROM revision rev
        WHERE rev.id_reserva = dr.id_reserva
          AND rev.id_bicicleta = dr.id_bicicleta
          AND rev.tipo_revision = 'DEVOLUCION'
     );

  IF v_sin_revision > 0 THEN
    RAISE_APPLICATION_ERROR(-20013, 'Todas las bicicletas deben contar con revisión de devolución antes de finalizar.');
  END IF;

  v_min_retraso := GREATEST(0, ROUND((p_devolucion_real - v_fin_prog) * 1440));

  IF v_min_retraso > 15 THEN
    FOR r_det IN (
      SELECT id_detalle_reserva, precio_hora_aplicado
        FROM detalle_reserva
       WHERE id_reserva = p_id_reserva
    ) LOOP
      v_recargo_bici := fn_calcular_recargo(r_det.precio_hora_aplicado, v_min_retraso);
      IF v_recargo_bici > 0 THEN
        INSERT INTO cargo (
          id_detalle_reserva, id_detalle_revision, tipo,
          minutos_retraso, descripcion, monto, fecha_hora
        ) VALUES (
          r_det.id_detalle_reserva, NULL, 'RETRASO',
          v_min_retraso, 'Recargo por retraso de ' || v_min_retraso || ' min', v_recargo_bici, p_devolucion_real
        );
        v_total_retraso := v_total_retraso + v_recargo_bici;
      END IF;
    END LOOP;
  END IF;

  SELECT NVL(SUM(c.monto), 0)
    INTO v_total_dano
    FROM detalle_reserva dr
    JOIN cargo c ON c.id_detalle_reserva = dr.id_detalle_reserva
   WHERE dr.id_reserva = p_id_reserva
     AND c.tipo = 'DANO';

  SELECT NVL(SUM(deposito_aplicado), 0)
    INTO v_deposito_total
    FROM detalle_reserva
   WHERE id_reserva = p_id_reserva;

  SELECT id_concepto_pago INTO v_id_conc_retraso FROM concepto_pago WHERE nombre = 'RECARGO_RETRASO';
  SELECT id_concepto_pago INTO v_id_conc_dano    FROM concepto_pago WHERE nombre = 'CARGO_DANO';
  SELECT id_concepto_pago INTO v_id_conc_devdep  FROM concepto_pago WHERE nombre = 'DEVOLUCION_DEPOSITO';

  IF v_total_retraso > 0 THEN
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
    VALUES (p_id_reserva, v_id_conc_retraso, p_id_usuario, p_devolucion_real, v_total_retraso, p_metodo_liquidacion, 'Recargo retraso ' || v_folio);
  END IF;

  IF v_total_dano > 0 THEN
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
    VALUES (p_id_reserva, v_id_conc_dano, p_id_usuario, p_devolucion_real, v_total_dano, p_metodo_liquidacion, 'Cargos por daño ' || v_folio);
  END IF;

  v_devolucion_dep := GREATEST(v_deposito_total - (v_total_retraso + v_total_dano), 0);
  IF v_devolucion_dep > 0 THEN
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
    VALUES (p_id_reserva, v_id_conc_devdep, p_id_usuario, p_devolucion_real, v_devolucion_dep, p_metodo_liquidacion, 'Devolución depósito ' || v_folio);
  END IF;

  UPDATE reserva
     SET estado = 'FINALIZADA',
         devolucion_real = p_devolucion_real,
         id_sucursal_devolucion_real = p_id_sucursal_dev_real,
         id_usuario_recibe = p_id_usuario
   WHERE id_reserva = p_id_reserva;

  SELECT id_estado_bicicleta INTO v_id_est_disp FROM estado_bicicleta WHERE nombre = 'DISPONIBLE';
  SELECT id_estado_bicicleta INTO v_id_est_mant FROM estado_bicicleta WHERE nombre = 'EN_MANTENIMIENTO';

  FOR r_bici IN (SELECT id_bicicleta FROM detalle_reserva WHERE id_reserva = p_id_reserva) LOOP
    SELECT resultado_general
      INTO v_res_rev
      FROM revision
     WHERE id_reserva = p_id_reserva
       AND id_bicicleta = r_bici.id_bicicleta
       AND tipo_revision = 'DEVOLUCION'
     ORDER BY fecha_hora DESC
     FETCH FIRST 1 ROW ONLY;

    pkg_contexto.set_contexto(p_id_usuario, 'Devolución de reserva ' || v_folio);
    IF v_res_rev = 'CON_FALLAS' THEN
      UPDATE bicicleta
         SET id_sucursal_actual = p_id_sucursal_dev_real,
             id_estado_bicicleta = v_id_est_mant
       WHERE id_bicicleta = r_bici.id_bicicleta;
    ELSE
      UPDATE bicicleta
         SET id_sucursal_actual = p_id_sucursal_dev_real,
             id_estado_bicicleta = v_id_est_disp
       WHERE id_bicicleta = r_bici.id_bicicleta;
    END IF;
    pkg_contexto.limpiar;
  END LOOP;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    ROLLBACK TO sp_ini_devolucion;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20016, 'La reserva indicada no existe.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_devolucion;
    pkg_contexto.limpiar;
    RAISE;
END sp_registrar_devolucion;
/

CREATE OR REPLACE PROCEDURE sp_marcar_no_presentadas(p_cantidad OUT NUMBER) IS
  v_id_est_disp    NUMBER(10);
  v_id_conc_penal  NUMBER(10);
  v_anticipo       NUMBER(10,2);
  v_metodo         VARCHAR2(15);
  v_otras_reservas NUMBER;
BEGIN
  p_cantidad := 0;
  SELECT id_estado_bicicleta INTO v_id_est_disp FROM estado_bicicleta WHERE nombre = 'DISPONIBLE';
  SELECT id_concepto_pago INTO v_id_conc_penal FROM concepto_pago WHERE nombre = 'PENALIZACION_CANCELACION';

  FOR r_res IN (
    SELECT id_reserva, folio
      FROM reserva
     WHERE estado IN ('PENDIENTE_PAGO','CONFIRMADA')
       AND CURRENT_DATE > inicio_programado + (60 / 1440)
       FOR UPDATE SKIP LOCKED
  ) LOOP
    UPDATE reserva SET estado = 'NO_PRESENTADA' WHERE id_reserva = r_res.id_reserva;
    p_cantidad := p_cantidad + 1;

    SELECT NVL(SUM(p.monto), 0), NVL(MAX(p.metodo), 'TARJETA')
      INTO v_anticipo, v_metodo
      FROM pago p
      JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
     WHERE p.id_reserva = r_res.id_reserva
       AND cp.nombre = 'ANTICIPO';

    IF v_anticipo > 0 THEN
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, referencia)
      VALUES (r_res.id_reserva, v_id_conc_penal, NULL, CURRENT_DATE, v_anticipo, v_metodo, 'Retención por no presentada ' || r_res.folio);
    END IF;

    FOR r_bici IN (SELECT id_bicicleta FROM detalle_reserva WHERE id_reserva = r_res.id_reserva) LOOP
      SELECT COUNT(*)
        INTO v_otras_reservas
        FROM detalle_reserva dr
        JOIN reserva r ON r.id_reserva = dr.id_reserva
       WHERE dr.id_bicicleta = r_bici.id_bicicleta
         AND r.id_reserva <> r_res.id_reserva
         AND r.estado IN ('PENDIENTE_PAGO','CONFIRMADA','EN_CURSO');

      IF v_otras_reservas = 0 THEN
        pkg_contexto.set_contexto(NULL, 'Liberada por no presentada ' || r_res.folio);
        UPDATE bicicleta
           SET id_estado_bicicleta = v_id_est_disp
         WHERE id_bicicleta = r_bici.id_bicicleta
           AND id_estado_bicicleta = (SELECT id_estado_bicicleta FROM estado_bicicleta WHERE nombre = 'RESERVADA');
        pkg_contexto.limpiar;
      END IF;
    END LOOP;
  END LOOP;
END sp_marcar_no_presentadas;
/

CREATE OR REPLACE PROCEDURE sp_cambiar_estado_bicicleta(
  p_id_bicicleta    IN NUMBER,
  p_id_estado_nuevo IN NUMBER,
  p_id_usuario      IN NUMBER,
  p_motivo          IN VARCHAR2
) IS
BEGIN
  pkg_contexto.set_contexto(p_id_usuario, p_motivo);
  UPDATE bicicleta
     SET id_estado_bicicleta = p_id_estado_nuevo
   WHERE id_bicicleta = p_id_bicicleta;
  IF SQL%ROWCOUNT = 0 THEN
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20020, 'La bicicleta especificada no existe.');
  END IF;
  pkg_contexto.limpiar;
EXCEPTION
  WHEN OTHERS THEN
    pkg_contexto.limpiar;
    RAISE;
END sp_cambiar_estado_bicicleta;
/

CREATE OR REPLACE PROCEDURE sp_abrir_orden_mantenimiento(
  p_id_bicicleta    IN  NUMBER,
  p_id_revision     IN  NUMBER,
  p_id_usuario      IN  NUMBER,
  p_descripcion     IN  VARCHAR2,
  p_costo_mano_obra IN  NUMBER DEFAULT 0,
  p_id_orden        OUT NUMBER
) IS
  v_id_est_mant NUMBER(10);
BEGIN
  SAVEPOINT sp_ini_abrir_mant;
  SELECT id_estado_bicicleta INTO v_id_est_mant FROM estado_bicicleta WHERE nombre = 'EN_MANTENIMIENTO';

  INSERT INTO orden_mantenimiento (
    id_bicicleta, id_revision, id_usuario_responsable,
    descripcion_trabajo, costo_mano_obra, fecha_inicio
  ) VALUES (
    p_id_bicicleta, p_id_revision, p_id_usuario,
    p_descripcion, p_costo_mano_obra, CURRENT_DATE
  ) RETURNING id_orden_mantenimiento INTO p_id_orden;

  pkg_contexto.set_contexto(p_id_usuario, 'Apertura orden de mantenimiento #' || p_id_orden);
  UPDATE bicicleta
     SET id_estado_bicicleta = v_id_est_mant
   WHERE id_bicicleta = p_id_bicicleta
     AND id_estado_bicicleta <> v_id_est_mant;
  pkg_contexto.limpiar;
EXCEPTION
  WHEN DUP_VAL_ON_INDEX THEN
    ROLLBACK TO sp_ini_abrir_mant;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20021, 'La bicicleta ya tiene una orden de mantenimiento abierta.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_abrir_mant;
    pkg_contexto.limpiar;
    RAISE;
END sp_abrir_orden_mantenimiento;
/

CREATE OR REPLACE PROCEDURE sp_cerrar_mantenimiento(
  p_id_orden        IN NUMBER,
  p_resultado       IN VARCHAR2,
  p_id_usuario      IN NUMBER,
  p_costo_mano_obra IN NUMBER DEFAULT NULL
) IS
  v_id_bicicleta NUMBER(10);
  v_fecha_fin    DATE;
  v_est_dest_nom VARCHAR2(30);
  v_id_est_dest  NUMBER(10);
BEGIN
  SAVEPOINT sp_ini_cerrar_mant;

  SELECT id_bicicleta, fecha_fin
    INTO v_id_bicicleta, v_fecha_fin
    FROM orden_mantenimiento
   WHERE id_orden_mantenimiento = p_id_orden
     FOR UPDATE;

  IF v_fecha_fin IS NOT NULL THEN
    RAISE_APPLICATION_ERROR(-20022, 'La orden de mantenimiento ya se encuentra cerrada.');
  END IF;

  CASE p_resultado
    WHEN 'DISPONIBLE'     THEN v_est_dest_nom := 'DISPONIBLE';
    WHEN 'FUERA_SERVICIO' THEN v_est_dest_nom := 'FUERA_DE_SERVICIO';
    WHEN 'BAJA'           THEN v_est_dest_nom := 'DADA_DE_BAJA';
    ELSE RAISE_APPLICATION_ERROR(-20022, 'Resultado de cierre no válido.');
  END CASE;

  SELECT id_estado_bicicleta INTO v_id_est_dest FROM estado_bicicleta WHERE nombre = v_est_dest_nom;

  UPDATE orden_mantenimiento
     SET fecha_fin        = CURRENT_DATE,
         resultado_cierre = p_resultado,
         costo_mano_obra  = NVL(p_costo_mano_obra, costo_mano_obra)
   WHERE id_orden_mantenimiento = p_id_orden;

  pkg_contexto.set_contexto(p_id_usuario, 'Cierre orden de mantenimiento #' || p_id_orden || ' (' || p_resultado || ')');
  UPDATE bicicleta
     SET id_estado_bicicleta = v_id_est_dest
   WHERE id_bicicleta = v_id_bicicleta;
  pkg_contexto.limpiar;
EXCEPTION
  WHEN NO_DATA_FOUND THEN
    ROLLBACK TO sp_ini_cerrar_mant;
    pkg_contexto.limpiar;
    RAISE_APPLICATION_ERROR(-20022, 'La orden de mantenimiento no existe.');
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_cerrar_mant;
    pkg_contexto.limpiar;
    RAISE;
END sp_cerrar_mantenimiento;
/

CREATE OR REPLACE PROCEDURE sp_cambiar_tarifa(
  p_id_tipo_bicicleta IN  NUMBER,
  p_precio_hora       IN  NUMBER,
  p_precio_dia        IN  NUMBER,
  p_vigente_desde     IN  DATE DEFAULT TRUNC(CURRENT_DATE),
  p_id_tarifa         OUT NUMBER
) IS
  v_id_actual    NUMBER(10);
  v_desde_actual DATE;
BEGIN
  SAVEPOINT sp_ini_tarifa;

  BEGIN
    SELECT id_tarifa, vigente_desde
      INTO v_id_actual, v_desde_actual
      FROM tarifa
     WHERE id_tipo_bicicleta = p_id_tipo_bicicleta
       AND vigente_hasta IS NULL
       FOR UPDATE;

    IF TRUNC(p_vigente_desde) <= v_desde_actual THEN
      RAISE_APPLICATION_ERROR(-20025, 'La nueva fecha de vigencia debe ser posterior a la tarifa actual.');
    END IF;

    UPDATE tarifa
       SET vigente_hasta = TRUNC(p_vigente_desde) - 1
     WHERE id_tarifa = v_id_actual;
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      NULL;
  END;

  INSERT INTO tarifa (
    id_tipo_bicicleta, precio_hora, precio_dia, vigente_desde, vigente_hasta
  ) VALUES (
    p_id_tipo_bicicleta, p_precio_hora, p_precio_dia, TRUNC(p_vigente_desde), NULL
  ) RETURNING id_tarifa INTO p_id_tarifa;
EXCEPTION
  WHEN OTHERS THEN
    ROLLBACK TO sp_ini_tarifa;
    RAISE;
END sp_cambiar_tarifa;
/

BEGIN
  BEGIN
    DBMS_SCHEDULER.DROP_JOB(job_name => 'JOB_MARCAR_NO_PRESENTADAS', force => TRUE);
  EXCEPTION
    WHEN OTHERS THEN NULL;
  END;

  DBMS_SCHEDULER.CREATE_JOB(
    job_name        => 'JOB_MARCAR_NO_PRESENTADAS',
    job_type        => 'PLSQL_BLOCK',
    job_action      => 'DECLARE v_n NUMBER; BEGIN EXECUTE IMMEDIATE ''ALTER SESSION SET TIME_ZONE = ''''America/Mexico_City''''''; sp_marcar_no_presentadas(v_n); COMMIT; END;',
    start_date      => SYSTIMESTAMP AT TIME ZONE 'America/Mexico_City',
    repeat_interval => 'FREQ=MINUTELY;INTERVAL=15',
    enabled         => TRUE
  );
END;
/

-- Consulta 1: Bicicletas disponibles de un tipo y sucursal dados para un rango de fecha y hora sin traslape.
SELECT b.id_bicicleta,
       b.codigo_interno,
       tb.nombre AS tipo_bicicleta,
       s.nombre AS sucursal,
       eb.nombre AS estado,
       b.marca,
       b.modelo,
       b.rodada
  FROM bicicleta b
  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
 WHERE tb.nombre = 'Urbana'
   AND s.nombre = 'Centro Histórico'
   AND eb.permite_renta = 'S'
   AND NOT EXISTS (
     SELECT 1
       FROM detalle_reserva dr
       JOIN reserva r ON r.id_reserva = dr.id_reserva
      WHERE dr.id_bicicleta = b.id_bicicleta
        AND r.estado IN ('PENDIENTE_PAGO','CONFIRMADA','EN_CURSO')
        AND r.inicio_programado < TIMESTAMP '2026-11-22 14:00:00'
        AND r.fin_programado    > TIMESTAMP '2026-11-22 10:00:00'
   )
 ORDER BY b.codigo_interno;

-- Consulta 2: Ingresos por mes, por sucursal y por tipo de bicicleta con subtotales (ROLLUP).
WITH pagos_reserva AS (
  SELECT p.id_reserva,
         TRUNC(MIN(p.fecha_hora), 'MM') AS mes,
         SUM(CASE WHEN cp.es_ingreso = 'S' THEN p.monto ELSE -p.monto END) AS ingreso_neto
    FROM pago p
    JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
   WHERE cp.afecta_ingresos = 'S'
   GROUP BY p.id_reserva
)
SELECT NVL(TO_CHAR(pr.mes, 'YYYY-MM'), 'TOTAL GENERAL') AS mes,
       NVL(s.nombre, 'SUBTOTAL MES') AS sucursal,
       NVL(tb.nombre, 'SUBTOTAL SUCURSAL') AS tipo_bicicleta,
       ROUND(SUM(pr.ingreso_neto * (dr.subtotal / NULLIF(r.total_estimado, 0))), 2) AS ingresos_mxn
  FROM pagos_reserva pr
  JOIN reserva r ON r.id_reserva = pr.id_reserva
  JOIN sucursal s ON s.id_sucursal = r.id_sucursal_recogida
  JOIN detalle_reserva dr ON dr.id_reserva = r.id_reserva
  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
 GROUP BY ROLLUP (TO_CHAR(pr.mes, 'YYYY-MM'), s.nombre, tb.nombre)
 ORDER BY TO_CHAR(pr.mes, 'YYYY-MM') NULLS LAST, s.nombre NULLS LAST, tb.nombre NULLS LAST;

-- Consulta 3: Las 5 bicicletas más rentadas y las 5 menos rentadas.
WITH conteo AS (
  SELECT b.id_bicicleta,
         b.codigo_interno,
         tb.nombre AS tipo_bicicleta,
         COUNT(dr.id_detalle_reserva) AS total_rentas
    FROM bicicleta b
    JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
    LEFT JOIN detalle_reserva dr ON dr.id_bicicleta = b.id_bicicleta
    LEFT JOIN reserva r ON r.id_reserva = dr.id_reserva AND r.estado IN ('EN_CURSO','FINALIZADA')
   GROUP BY b.id_bicicleta, b.codigo_interno, tb.nombre
),
rankeado AS (
  SELECT codigo_interno,
         tipo_bicicleta,
         total_rentas,
         ROW_NUMBER() OVER (ORDER BY total_rentas DESC, codigo_interno ASC) AS rn_mas,
         ROW_NUMBER() OVER (ORDER BY total_rentas ASC, codigo_interno ASC)  AS rn_menos
    FROM conteo
)
SELECT CASE WHEN rn_mas <= 5 THEN 'TOP 5 MAS RENTADAS' ELSE 'TOP 5 MENOS RENTADAS' END AS categoria,
       codigo_interno,
       tipo_bicicleta,
       total_rentas
  FROM rankeado
 WHERE rn_mas <= 5 OR rn_menos <= 5
 ORDER BY categoria, total_rentas DESC, codigo_interno;

-- Consulta 4: Clientes con más reservas finalizadas y monto total pagado.
SELECT c.id_cliente,
       u.nombres || ' ' || u.apellidos AS cliente,
       p_pais.nombre AS pais,
       COUNT(DISTINCT r.id_reserva) AS reservas_finalizadas,
       NVL(SUM(CASE WHEN cp.es_ingreso = 'S' THEN pg.monto ELSE -pg.monto END), 0) AS total_pagado_mxn
  FROM cliente c
  JOIN usuario u ON u.id_usuario = c.id_usuario
  JOIN pais p_pais ON p_pais.id_pais = c.id_pais
  JOIN reserva r ON r.id_cliente = c.id_cliente AND r.estado = 'FINALIZADA'
  LEFT JOIN pago pg ON pg.id_reserva = r.id_reserva
  LEFT JOIN concepto_pago cp ON cp.id_concepto_pago = pg.id_concepto_pago AND cp.afecta_ingresos = 'S'
 GROUP BY c.id_cliente, u.nombres, u.apellidos, p_pais.nombre
 ORDER BY reservas_finalizadas DESC, total_pagado_mxn DESC;

-- Consulta 5: Bicicletas con al menos una revisión con resultado FALLA en los últimos 30 días y el punto que falló.
SELECT b.codigo_interno,
       tb.nombre AS tipo_bicicleta,
       rev.fecha_hora,
       rev.tipo_revision,
       pi.nombre AS punto_falla,
       dr.comentario
  FROM revision rev
  JOIN bicicleta b ON b.id_bicicleta = rev.id_bicicleta
  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
  JOIN detalle_revision dr ON dr.id_revision = rev.id_revision
  JOIN punto_inspeccion pi ON pi.id_punto_inspeccion = dr.id_punto_inspeccion
 WHERE dr.resultado = 'FALLA'
   AND rev.fecha_hora >= CURRENT_DATE - 30
 ORDER BY rev.fecha_hora DESC, b.codigo_interno;

-- Consulta 6: Reservas canceladas y no presentadas con el monto retenido.
SELECT r.folio,
       r.estado,
       u.nombres || ' ' || u.apellidos AS cliente,
       r.inicio_programado,
       r.total_estimado,
       NVL(SUM(CASE WHEN cp.nombre = 'ANTICIPO' THEN p.monto END), 0) AS anticipo_pagado,
       NVL(SUM(CASE WHEN cp.nombre = 'REEMBOLSO_ANTICIPO' THEN p.monto END), 0) AS reembolsado,
       NVL(SUM(CASE WHEN cp.nombre = 'PENALIZACION_CANCELACION' THEN p.monto END), 0) AS monto_retenido
  FROM reserva r
  JOIN cliente c ON c.id_cliente = r.id_cliente
  JOIN usuario u ON u.id_usuario = c.id_usuario
  LEFT JOIN pago p ON p.id_reserva = r.id_reserva
  LEFT JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
 WHERE r.estado IN ('CANCELADA','NO_PRESENTADA')
 GROUP BY r.folio, r.estado, u.nombres, u.apellidos, r.inicio_programado, r.total_estimado
 ORDER BY r.inicio_programado DESC;

-- Consulta 7: Porcentaje de ocupación por sucursal en un periodo (octubre-noviembre 2026).
WITH periodo AS (
  SELECT DATE '2026-10-01' AS f_ini, DATE '2026-12-01' AS f_fin FROM dual
),
flota AS (
  SELECT id_sucursal_actual AS id_sucursal, COUNT(*) AS total_bicis
    FROM bicicleta b
    JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
   WHERE eb.nombre <> 'DADA_DE_BAJA'
   GROUP BY id_sucursal_actual
),
horas_uso AS (
  SELECT r.id_sucursal_recogida AS id_sucursal,
         SUM(
           GREATEST(0,
             LEAST(NVL(r.devolucion_real, r.fin_programado), p.f_fin) -
             GREATEST(NVL(r.entrega_real, r.inicio_programado), p.f_ini)
           ) * 24
         ) AS horas_rentadas
    FROM reserva r
    JOIN detalle_reserva dr ON dr.id_reserva = r.id_reserva
    CROSS JOIN periodo p
   WHERE r.estado IN ('EN_CURSO','FINALIZADA')
     AND NVL(r.entrega_real, r.inicio_programado) < p.f_fin
     AND NVL(r.devolucion_real, r.fin_programado) > p.f_ini
   GROUP BY r.id_sucursal_recogida
)
SELECT s.nombre AS sucursal,
       NVL(f.total_bicis, 0) AS bicicletas_activas,
       ROUND(NVL(hu.horas_rentadas, 0), 2) AS horas_rentadas,
       ROUND(NVL(f.total_bicis, 0) * (p.f_fin - p.f_ini) * 12, 2) AS horas_disponibles,
       ROUND(
         NVL(hu.horas_rentadas, 0) * 100 /
         NULLIF(NVL(f.total_bicis, 0) * (p.f_fin - p.f_ini) * 12, 0),
         2
       ) AS porcentaje_ocupacion
  FROM sucursal s
  CROSS JOIN periodo p
  LEFT JOIN flota f ON f.id_sucursal = s.id_sucursal
  LEFT JOIN horas_uso hu ON hu.id_sucursal = s.id_sucursal
 ORDER BY porcentaje_ocupacion DESC NULLS LAST;

-- Consulta 8: Historial completo de estados de una bicicleta con el usuario responsable.
SELECT b.codigo_interno,
       hb.fecha_hora,
       ea.nombre AS estado_anterior,
       en.nombre AS estado_nuevo,
       hb.motivo,
       NVL(u.nombres || ' ' || u.apellidos, 'SISTEMA') AS responsable
  FROM historial_bicicleta hb
  JOIN bicicleta b ON b.id_bicicleta = hb.id_bicicleta
  JOIN estado_bicicleta ea ON ea.id_estado_bicicleta = hb.id_estado_anterior
  JOIN estado_bicicleta en ON en.id_estado_bicicleta = hb.id_estado_nuevo
  LEFT JOIN usuario u ON u.id_usuario = hb.id_usuario
 WHERE b.codigo_interno = 'URB-011'
 ORDER BY hb.fecha_hora DESC, hb.id_historial DESC;

-- Consulta 9: Bicicletas con más de 15 días sin revisión periódica (RN-15).
SELECT codigo_interno,
       tipo_bicicleta,
       sucursal_actual,
       estado,
       ultima_revision_periodica,
       dias_sin_revision
  FROM v_alerta_revision_periodica
 ORDER BY dias_sin_revision DESC, codigo_interno;

-- Consulta 10: Devoluciones con retraso, minutos de retraso y recargo cobrado.
SELECT r.folio,
       u.nombres || ' ' || u.apellidos AS cliente,
       b.codigo_interno,
       r.fin_programado,
       r.devolucion_real,
       c.minutos_retraso,
       c.monto AS recargo_mxn
  FROM cargo c
  JOIN detalle_reserva dr ON dr.id_detalle_reserva = c.id_detalle_reserva
  JOIN reserva r ON r.id_reserva = dr.id_reserva
  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
  JOIN cliente cl ON cl.id_cliente = r.id_cliente
  JOIN usuario u ON u.id_usuario = cl.id_usuario
 WHERE c.tipo = 'RETRASO'
 ORDER BY c.minutos_retraso DESC, r.folio;

-- Validación Anexo B (fn_calcular_costo y fn_calcular_recargo).
SELECT 'Caso 1 Urbana 3h40m' AS caso,
       fn_calcular_costo((SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Urbana'),
                         TO_DATE('2026-09-10 10:00', 'YYYY-MM-DD HH24:MI'),
                         TO_DATE('2026-09-10 13:40', 'YYYY-MM-DD HH24:MI')) AS resultado
  FROM dual
UNION ALL
SELECT 'Caso 2 Urbana 3h10m',
       fn_calcular_costo((SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Urbana'),
                         TO_DATE('2026-09-10 10:00', 'YYYY-MM-DD HH24:MI'),
                         TO_DATE('2026-09-10 13:10', 'YYYY-MM-DD HH24:MI'))
  FROM dual
UNION ALL
SELECT 'Caso 3 Montaña 8h',
       fn_calcular_costo((SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Montaña'),
                         TO_DATE('2026-09-10 08:00', 'YYYY-MM-DD HH24:MI'),
                         TO_DATE('2026-09-10 16:00', 'YYYY-MM-DD HH24:MI'))
  FROM dual
UNION ALL
SELECT 'Caso 4 Eléctrica 2d 3h',
       fn_calcular_costo((SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Eléctrica'),
                         TO_DATE('2026-09-10 09:00', 'YYYY-MM-DD HH24:MI'),
                         TO_DATE('2026-09-12 12:00', 'YYYY-MM-DD HH24:MI'))
  FROM dual
UNION ALL
SELECT 'Caso 5 Eléctrica 2d 3h Guelaguetza (+20%)',
       fn_calcular_costo((SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Eléctrica'),
                         TO_DATE('2026-07-20 09:00', 'YYYY-MM-DD HH24:MI'),
                         TO_DATE('2026-07-22 12:00', 'YYYY-MM-DD HH24:MI'))
  FROM dual
UNION ALL
SELECT 'Caso 6 Recargo 50 min Urbana',
       fn_calcular_recargo(50, 50)
  FROM dual;

SELECT object_name, object_type, status
  FROM user_objects
 WHERE object_type IN ('VIEW','FUNCTION','PROCEDURE','PACKAGE','PACKAGE BODY','TRIGGER')
 ORDER BY object_type, object_name;