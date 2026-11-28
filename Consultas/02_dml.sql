SET DEFINE OFF
ALTER SESSION SET TIME_ZONE = 'America/Mexico_City';

BEGIN
  EXECUTE IMMEDIATE 'ALTER TRIGGER trg_bicicleta_historial DISABLE';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/

BEGIN
  EXECUTE IMMEDIATE 'ALTER TRIGGER trg_detalle_rev_falla DISABLE';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/

DECLARE
  v_usr_adm     NUMBER(10);
  v_usr_lupita  NUMBER(10);
  v_usr_tono    NUMBER(10);
  v_usr_mateo   NUMBER(10);
  v_usr_ximena  NUMBER(10);

  v_suc_cen     NUMBER(10);
  v_suc_lla     NUMBER(10);
  v_suc_jal     NUMBER(10);

  v_temp_guel   NUMBER(10);
  v_temp_muer   NUMBER(10);

  v_cp_ant      NUMBER(10);
  v_cp_sal      NUMBER(10);
  v_cp_dep      NUMBER(10);
  v_cp_devdep   NUMBER(10);
  v_cp_ret      NUMBER(10);
  v_cp_dan      NUMBER(10);
  v_cp_pen      NUMBER(10);
  v_cp_reem     NUMBER(10);

  v_est_disp    NUMBER(10);
  v_est_res     NUMBER(10);
  v_est_ren     NUMBER(10);
  v_est_rev     NUMBER(10);
  v_est_man     NUMBER(10);
  v_est_fs      NUMBER(10);
  v_est_baja    NUMBER(10);

  v_id_res      NUMBER(10);
  v_id_det1     NUMBER(10);
  v_id_det2     NUMBER(10);
  v_id_det3     NUMBER(10);
  v_id_rev      NUMBER(10);
  v_id_rev_f1   NUMBER(10);
  v_id_rev_f2   NUMBER(10);
  v_id_rev_f3   NUMBER(10);
  v_id_rev_f4   NUMBER(10);
  v_id_drev_f   NUMBER(10);
  v_id_orden    NUMBER(10);

  TYPE t_num_arr IS TABLE OF NUMBER(10) INDEX BY PLS_INTEGER;
  v_clis        t_num_arr;

  FUNCTION get_bici(p_cod VARCHAR2) RETURN NUMBER IS
    v_id NUMBER(10);
  BEGIN
    SELECT id_bicicleta INTO v_id FROM bicicleta WHERE codigo_interno = p_cod;
    RETURN v_id;
  END;

  PROCEDURE add_rev(
    p_bici        NUMBER,
    p_usr         NUMBER,
    p_res         NUMBER,
    p_tipo        VARCHAR2,
    p_fecha       DATE,
    p_obs         VARCHAR2,
    p_falla_pt    VARCHAR2,
    p_ajuste_pt   VARCHAR2,
    p_rev_id      OUT NUMBER,
    p_det_f_id    OUT NUMBER
  ) IS
    v_res_gen VARCHAR2(15);
    v_pt_res  VARCHAR2(15);
    v_det_id  NUMBER(10);
  BEGIN
    p_det_f_id := NULL;
    IF p_falla_pt IS NOT NULL THEN
      v_res_gen := 'CON_FALLAS';
    ELSIF p_ajuste_pt IS NOT NULL THEN
      v_res_gen := 'CON_AJUSTES';
    ELSE
      v_res_gen := 'CORRECTA';
    END IF;

    INSERT INTO revision (id_bicicleta, id_usuario, id_reserva, tipo_revision, fecha_hora, observaciones, resultado_general)
    VALUES (p_bici, p_usr, p_res, p_tipo, p_fecha, p_obs, v_res_gen)
    RETURNING id_revision INTO p_rev_id;

    FOR pt IN (
      SELECT pi.id_punto_inspeccion, pi.nombre
        FROM bicicleta b
        JOIN punto_inspeccion_tipo pit ON pit.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN punto_inspeccion pi ON pi.id_punto_inspeccion = pit.id_punto_inspeccion
       WHERE b.id_bicicleta = p_bici
    ) LOOP
      IF p_falla_pt IS NOT NULL AND pt.nombre = p_falla_pt THEN
        v_pt_res := 'FALLA';
      ELSIF p_ajuste_pt IS NOT NULL AND pt.nombre = p_ajuste_pt THEN
        v_pt_res := 'REQUIERE_AJUSTE';
      ELSE
        v_pt_res := 'CORRECTO';
      END IF;

      INSERT INTO detalle_revision (id_revision, id_punto_inspeccion, resultado, comentario)
      VALUES (p_rev_id, pt.id_punto_inspeccion, v_pt_res,
              CASE v_pt_res WHEN 'FALLA' THEN p_obs WHEN 'REQUIERE_AJUSTE' THEN 'Ajuste menor en mostrador' ELSE NULL END)
      RETURNING id_detalle_revision INTO v_det_id;

      IF v_pt_res = 'FALLA' OR (p_falla_pt IS NULL AND v_pt_res = 'REQUIERE_AJUSTE') THEN
        p_det_f_id := v_det_id;
      END IF;
    END LOOP;
  END;

  PROCEDURE add_simple_fin_res(
    p_folio        VARCHAR2,
    p_cli          NUMBER,
    p_suc_rec      NUMBER,
    p_suc_dev      NUMBER,
    p_bici         NUMBER,
    p_ini          DATE,
    p_horas        NUMBER,
    p_temp         NUMBER,
    p_pct          NUMBER,
    p_retraso_min  NUMBER,
    p_falla_pt     VARCHAR2,
    p_dano_monto   NUMBER,
    p_dano_desc    VARCHAR2,
    p_emp_ent      NUMBER,
    p_emp_rec      NUMBER,
    p_hist_2025    BOOLEAN,
    p_out_rev_f    OUT NUMBER
  ) IS
    v_tipo        NUMBER(10);
    v_tarifa      NUMBER(10);
    v_ph          NUMBER(8,2);
    v_pd          NUMBER(8,2);
    v_dep         NUMBER(8,2);
    v_sub         NUMBER(10,2);
    v_ant         NUMBER(10,2);
    v_sal         NUMBER(10,2);
    v_rec         NUMBER(10,2) := 0;
    v_dev_dep     NUMBER(10,2);
    v_fin         DATE := p_ini + p_horas / 24;
    v_dev_real    DATE := v_fin + p_retraso_min / 1440;
    v_rid         NUMBER(10);
    v_did         NUMBER(10);
    v_rv_tmp      NUMBER(10);
    v_dr_tmp      NUMBER(10);
  BEGIN
    p_out_rev_f := NULL;
    SELECT b.id_tipo_bicicleta, tb.deposito_garantia
      INTO v_tipo, v_dep
      FROM bicicleta b
      JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
     WHERE b.id_bicicleta = p_bici;

    IF p_hist_2025 THEN
      SELECT id_tarifa, precio_hora, precio_dia
        INTO v_tarifa, v_ph, v_pd
        FROM tarifa
       WHERE id_tipo_bicicleta = v_tipo AND vigente_hasta IS NOT NULL;
    ELSE
      SELECT id_tarifa, precio_hora, precio_dia
        INTO v_tarifa, v_ph, v_pd
        FROM tarifa
       WHERE id_tipo_bicicleta = v_tipo AND vigente_hasta IS NULL;
    END IF;

    v_sub := ROUND((FLOOR(p_horas / 24) * v_pd + LEAST(MOD(p_horas, 24) * v_ph, v_pd)) * (1 + p_pct / 100), 2);
    v_ant := ROUND(v_sub * 0.30, 2);
    v_sal := v_sub - v_ant;

    INSERT INTO reserva (
      folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, id_temporada,
      fecha_creacion, inicio_programado, fin_programado, estado, total_estimado,
      entrega_real, devolucion_real, id_sucursal_devolucion_real, id_usuario_entrega, id_usuario_recibe
    ) VALUES (
      p_folio, p_cli, p_suc_rec, p_suc_dev, p_temp,
      p_ini - 3, p_ini, v_fin, 'FINALIZADA', v_sub,
      p_ini + 5 / 1440, v_dev_real, p_suc_dev, p_emp_ent, p_emp_rec
    ) RETURNING id_reserva INTO v_rid;

    INSERT INTO detalle_reserva (
      id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado,
      porcentaje_temporada_aplicado, deposito_aplicado, subtotal
    ) VALUES (
      v_rid, p_bici, v_tarifa, v_ph, v_pd, p_pct, v_dep, v_sub
    ) RETURNING id_detalle_reserva INTO v_did;

    add_rev(p_bici, p_emp_ent, v_rid, 'ENTREGA', p_ini + 2 / 1440, 'Entrega sin novedad', NULL, NULL, v_rv_tmp, v_dr_tmp);
    add_rev(p_bici, p_emp_rec, v_rid, 'DEVOLUCION', v_dev_real, NVL(p_dano_desc, 'Devolución correcta'), p_falla_pt, NULL, v_rv_tmp, v_dr_tmp);
    IF p_falla_pt IS NOT NULL THEN
      p_out_rev_f := v_rv_tmp;
    END IF;

    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
    VALUES (v_rid, v_cp_ant, NULL, p_ini - 3, v_ant, 'TARJETA', '4242', 'Anticipo ' || p_folio);
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
    VALUES (v_rid, v_cp_sal, p_emp_ent, p_ini + 5 / 1440, v_sal, 'EFECTIVO', NULL, 'Saldo ' || p_folio);
    INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
    VALUES (v_rid, v_cp_dep, p_emp_ent, p_ini + 5 / 1440, v_dep, 'TARJETA', '4242', 'Depósito ' || p_folio);

    IF p_retraso_min > 15 THEN
      v_rec := ROUND(CEIL(p_retraso_min / 60) * v_ph * 1.5, 2);
      INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
      VALUES (v_did, NULL, 'RETRASO', p_retraso_min, 'Retraso de ' || p_retraso_min || ' min', v_rec, v_dev_real);
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_rid, v_cp_ret, p_emp_rec, v_dev_real, v_rec, 'EFECTIVO', NULL, 'Recargo retraso ' || p_folio);
    END IF;

    IF p_dano_monto > 0 THEN
      INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
      VALUES (v_did, v_dr_tmp, 'DANO', NULL, p_dano_desc, p_dano_monto, v_dev_real);
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_rid, v_cp_dan, p_emp_rec, v_dev_real, p_dano_monto, 'EFECTIVO', NULL, 'Cargo daño ' || p_folio);
    END IF;

    v_dev_dep := GREATEST(v_dep - (v_rec + p_dano_monto), 0);
    IF v_dev_dep > 0 THEN
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_rid, v_cp_devdep, p_emp_rec, v_dev_real, v_dev_dep, 'TARJETA', '4242', 'Devolución depósito ' || p_folio);
    END IF;
  END;
BEGIN
  SELECT id_usuario INTO v_usr_adm    FROM usuario WHERE correo = 'admin@bicioax.mx';
  SELECT id_usuario INTO v_usr_lupita FROM usuario WHERE correo = 'lupita.ruiz@bicioax.mx';
  SELECT id_usuario INTO v_usr_tono   FROM usuario WHERE correo = 'tono.perez@bicioax.mx';
  SELECT id_usuario INTO v_usr_mateo  FROM usuario WHERE correo = 'mateo.hernandez@bicioax.mx';
  SELECT id_usuario INTO v_usr_ximena FROM usuario WHERE correo = 'ximena.lopez@bicioax.mx';

  SELECT id_sucursal INTO v_suc_cen FROM sucursal WHERE nombre = 'Centro Histórico';
  SELECT id_sucursal INTO v_suc_lla FROM sucursal WHERE nombre = 'El Llano';
  SELECT id_sucursal INTO v_suc_jal FROM sucursal WHERE nombre = 'Jalatlaco';

  SELECT id_temporada INTO v_temp_guel FROM temporada WHERE nombre = 'Guelaguetza 2026';
  SELECT id_temporada INTO v_temp_muer FROM temporada WHERE nombre = 'Día de Muertos 2026';

  SELECT id_concepto_pago INTO v_cp_ant    FROM concepto_pago WHERE nombre = 'ANTICIPO';
  SELECT id_concepto_pago INTO v_cp_sal    FROM concepto_pago WHERE nombre = 'SALDO_RENTA';
  SELECT id_concepto_pago INTO v_cp_dep    FROM concepto_pago WHERE nombre = 'DEPOSITO';
  SELECT id_concepto_pago INTO v_cp_devdep FROM concepto_pago WHERE nombre = 'DEVOLUCION_DEPOSITO';
  SELECT id_concepto_pago INTO v_cp_ret    FROM concepto_pago WHERE nombre = 'RECARGO_RETRASO';
  SELECT id_concepto_pago INTO v_cp_dan    FROM concepto_pago WHERE nombre = 'CARGO_DANO';
  SELECT id_concepto_pago INTO v_cp_pen    FROM concepto_pago WHERE nombre = 'PENALIZACION_CANCELACION';
  SELECT id_concepto_pago INTO v_cp_reem   FROM concepto_pago WHERE nombre = 'REEMBOLSO_ANTICIPO';

  SELECT id_estado_bicicleta INTO v_est_disp FROM estado_bicicleta WHERE nombre = 'DISPONIBLE';
  SELECT id_estado_bicicleta INTO v_est_res  FROM estado_bicicleta WHERE nombre = 'RESERVADA';
  SELECT id_estado_bicicleta INTO v_est_ren  FROM estado_bicicleta WHERE nombre = 'EN_RENTA';
  SELECT id_estado_bicicleta INTO v_est_rev  FROM estado_bicicleta WHERE nombre = 'EN_REVISION';
  SELECT id_estado_bicicleta INTO v_est_man  FROM estado_bicicleta WHERE nombre = 'EN_MANTENIMIENTO';
  SELECT id_estado_bicicleta INTO v_est_fs   FROM estado_bicicleta WHERE nombre = 'FUERA_DE_SERVICIO';
  SELECT id_estado_bicicleta INTO v_est_baja FROM estado_bicicleta WHERE nombre = 'DADA_DE_BAJA';

  DECLARE
    v_i PLS_INTEGER := 0;
  BEGIN
    FOR r IN (
      SELECT c.id_cliente
        FROM cliente c
        JOIN usuario u ON u.id_usuario = c.id_usuario
       WHERE u.estado_cuenta = 'ACTIVA'
         AND c.fecha_nacimiento <= DATE '2005-01-01'
       ORDER BY c.id_cliente
    ) LOOP
      v_i := v_i + 1;
      v_clis(v_i) := r.id_cliente;
    END LOOP;
  END;

  INSERT INTO reserva (
    folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, id_temporada,
    fecha_creacion, inicio_programado, fin_programado, estado, total_estimado,
    entrega_real, devolucion_real, id_sucursal_devolucion_real, id_usuario_entrega, id_usuario_recibe
  ) VALUES (
    'R-2026-0147', v_clis(1), v_suc_cen, v_suc_lla, v_temp_muer,
    TO_DATE('2026-10-28 18:42','YYYY-MM-DD HH24:MI'),
    TO_DATE('2026-11-01 09:00','YYYY-MM-DD HH24:MI'),
    TO_DATE('2026-11-01 14:00','YYYY-MM-DD HH24:MI'),
    'FINALIZADA', 1320.00,
    TO_DATE('2026-11-01 09:05','YYYY-MM-DD HH24:MI'),
    TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'),
    v_suc_lla, v_usr_lupita, v_usr_tono
  ) RETURNING id_reserva INTO v_id_res;

  INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
  VALUES (v_id_res, (SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-004'),
          (SELECT id_tarifa FROM tarifa WHERE vigente_hasta IS NULL AND id_tipo_bicicleta = (SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Urbana')),
          50.00, 300.00, 20.00, 500.00, 300.00) RETURNING id_detalle_reserva INTO v_id_det1;

  INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
  VALUES (v_id_res, (SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'),
          (SELECT id_tarifa FROM tarifa WHERE vigente_hasta IS NULL AND id_tipo_bicicleta = (SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Urbana')),
          50.00, 300.00, 20.00, 500.00, 300.00) RETURNING id_detalle_reserva INTO v_id_det2;

  INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
  VALUES (v_id_res, (SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'ELE-002'),
          (SELECT id_tarifa FROM tarifa WHERE vigente_hasta IS NULL AND id_tipo_bicicleta = (SELECT id_tipo_bicicleta FROM tipo_bicicleta WHERE nombre = 'Eléctrica')),
          120.00, 750.00, 20.00, 3000.00, 720.00) RETURNING id_detalle_reserva INTO v_id_det3;

  add_rev(get_bici('URB-004'), v_usr_lupita, v_id_res, 'ENTREGA', TO_DATE('2026-11-01 09:02','YYYY-MM-DD HH24:MI'), 'Entrega correcta', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-011'), v_usr_lupita, v_id_res, 'ENTREGA', TO_DATE('2026-11-01 09:03','YYYY-MM-DD HH24:MI'), 'Entrega correcta', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('ELE-002'), v_usr_lupita, v_id_res, 'ENTREGA', TO_DATE('2026-11-01 09:04','YYYY-MM-DD HH24:MI'), 'Batería al 95%', NULL, NULL, v_id_rev, v_id_drev_f);

  add_rev(get_bici('URB-004'), v_usr_tono, v_id_res, 'DEVOLUCION', TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 'Ponchadura en llanta trasera', NULL, 'Llantas y presión', v_id_rev, v_id_drev_f);
  INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
  VALUES (v_id_det1, v_id_drev_f, 'DANO', NULL, 'Ponchadura trasera URB-004', 80.00, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'));

  add_rev(get_bici('URB-011'), v_usr_tono, v_id_res, 'DEVOLUCION', TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 'Falla en freno trasero; enviada a taller', 'Frenos delantero y trasero', NULL, v_id_rev_f1, v_id_drev_f);
  INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
  VALUES (v_id_det2, v_id_drev_f, 'DANO', NULL, 'Reparación de frenos URB-011', 150.00, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'));

  add_rev(get_bici('ELE-002'), v_usr_tono, v_id_res, 'DEVOLUCION', TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 'Batería al 20%, sin daños', NULL, NULL, v_id_rev, v_id_drev_f);

  INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
  VALUES (v_id_det1, NULL, 'RETRASO', 55, 'Retraso de 55 min URB-004', 75.00, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'));
  INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
  VALUES (v_id_det2, NULL, 'RETRASO', 55, 'Retraso de 55 min URB-011', 75.00, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'));
  INSERT INTO cargo (id_detalle_reserva, id_detalle_revision, tipo, minutos_retraso, descripcion, monto, fecha_hora)
  VALUES (v_id_det3, NULL, 'RETRASO', 55, 'Retraso de 55 min ELE-002', 180.00, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'));

  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_ant, NULL, TO_DATE('2026-10-28 18:42','YYYY-MM-DD HH24:MI'), 396.00, 'TARJETA', '8812', 'Anticipo R-2026-0147');
  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_sal, v_usr_lupita, TO_DATE('2026-11-01 09:05','YYYY-MM-DD HH24:MI'), 924.00, 'EFECTIVO', NULL, 'Saldo R-2026-0147');
  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_dep, v_usr_lupita, TO_DATE('2026-11-01 09:05','YYYY-MM-DD HH24:MI'), 4000.00, 'TARJETA', '8812', 'Depósito R-2026-0147');
  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_ret, v_usr_tono, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 330.00, 'EFECTIVO', NULL, 'Recargo retraso R-2026-0147');
  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_dan, v_usr_tono, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 230.00, 'EFECTIVO', NULL, 'Cargos daños R-2026-0147');
  INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
  VALUES (v_id_res, v_cp_devdep, v_usr_tono, TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 3440.00, 'TARJETA', '8812', 'Devolución depósito R-2026-0147');

  add_simple_fin_res('R-2025-0001', v_clis(2), v_suc_cen, v_suc_cen, get_bici('URB-001'), TO_DATE('2025-11-15 10:00','YYYY-MM-DD HH24:MI'), 4, NULL, 0, 0, NULL, 0, NULL, v_usr_lupita, v_usr_lupita, TRUE, v_id_rev);
  add_simple_fin_res('R-2025-0002', v_clis(3), v_suc_lla, v_suc_lla, get_bici('MNT-001'), TO_DATE('2025-12-10 09:00','YYYY-MM-DD HH24:MI'), 5, NULL, 0, 0, NULL, 0, NULL, v_usr_tono, v_usr_tono, TRUE, v_id_rev);

  add_simple_fin_res('R-2026-0001', v_clis(2), v_suc_cen, v_suc_cen, get_bici('URB-001'), TO_DATE('2026-07-18 09:00','YYYY-MM-DD HH24:MI'), 4, v_temp_guel, 20, 0, NULL, 0, NULL, v_usr_lupita, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0002', v_clis(4), v_suc_cen, v_suc_lla, get_bici('ELE-001'), TO_DATE('2026-07-20 09:00','YYYY-MM-DD HH24:MI'), 51, v_temp_guel, 20, 0, NULL, 0, NULL, v_usr_lupita, v_usr_tono, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0003', v_clis(5), v_suc_jal, v_suc_cen, get_bici('MNT-003'), TO_DATE('2026-07-22 10:00','YYYY-MM-DD HH24:MI'), 6, v_temp_guel, 20, 35, NULL, 0, NULL, v_usr_mateo, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0004', v_clis(6), v_suc_lla, v_suc_lla, get_bici('RUT-002'), TO_DATE('2026-07-25 08:30','YYYY-MM-DD HH24:MI'), 5, v_temp_guel, 20, 0, NULL, 0, NULL, v_usr_tono, v_usr_tono, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0005', v_clis(7), v_suc_cen, v_suc_cen, get_bici('TAN-001'), TO_DATE('2026-08-05 11:00','YYYY-MM-DD HH24:MI'), 3, NULL, 0, 0, NULL, 0, NULL, v_usr_ximena, v_usr_ximena, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0006', v_clis(8), v_suc_cen, v_suc_cen, get_bici('URB-002'), TO_DATE('2026-08-12 09:00','YYYY-MM-DD HH24:MI'), 8, NULL, 0, 45, NULL, 0, NULL, v_usr_lupita, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0007', v_clis(9), v_suc_jal, v_suc_jal, get_bici('ELE-004'), TO_DATE('2026-08-20 10:00','YYYY-MM-DD HH24:MI'), 4, NULL, 0, 0, NULL, 0, NULL, v_usr_mateo, v_usr_mateo, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0008', v_clis(10), v_suc_lla, v_suc_cen, get_bici('INF-001'), TO_DATE('2026-09-02 10:00','YYYY-MM-DD HH24:MI'), 3, NULL, 0, 0, NULL, 0, NULL, v_usr_tono, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0009', v_clis(2), v_suc_cen, v_suc_cen, get_bici('URB-001'), TO_DATE('2026-09-10 10:00','YYYY-MM-DD HH24:MI'), 4, NULL, 0, 0, NULL, 0, NULL, v_usr_lupita, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0010', v_clis(11), v_suc_lla, v_suc_lla, get_bici('MNT-001'), TO_DATE('2026-09-18 08:30','YYYY-MM-DD HH24:MI'), 8, NULL, 0, 0, NULL, 0, NULL, v_usr_tono, v_usr_tono, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0011', v_clis(12), v_suc_cen, v_suc_jal, get_bici('URB-003'), TO_DATE('2026-10-04 09:00','YYYY-MM-DD HH24:MI'), 6, NULL, 0, 75, NULL, 0, NULL, v_usr_lupita, v_usr_mateo, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0012', v_clis(13), v_suc_jal, v_suc_jal, get_bici('RUT-003'), TO_DATE('2026-10-08 08:30','YYYY-MM-DD HH24:MI'), 5, NULL, 0, 0, NULL, 0, NULL, v_usr_mateo, v_usr_mateo, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0013', v_clis(14), v_suc_cen, v_suc_cen, get_bici('ELE-001'), TO_DATE('2026-10-12 09:00','YYYY-MM-DD HH24:MI'), 24, NULL, 0, 0, NULL, 0, NULL, v_usr_ximena, v_usr_ximena, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0014', v_clis(1), v_suc_lla, v_suc_lla, get_bici('URB-007'), TO_DATE('2026-10-16 10:00','YYYY-MM-DD HH24:MI'), 4, NULL, 0, 0, NULL, 0, NULL, v_usr_tono, v_usr_tono, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0015', v_clis(2), v_suc_cen, v_suc_cen, get_bici('URB-001'), TO_DATE('2026-10-20 09:00','YYYY-MM-DD HH24:MI'), 5, NULL, 0, 0, NULL, 0, NULL, v_usr_lupita, v_usr_lupita, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0016', v_clis(3), v_suc_jal, v_suc_cen, get_bici('MNT-003'), TRUNC(CURRENT_DATE) - 18 + 9/24, 5, v_temp_muer, 20, 0, 'Cambios (transmisión)', 220.00, 'Desviador trasero doblado', v_usr_mateo, v_usr_lupita, FALSE, v_id_rev_f2);
  add_simple_fin_res('R-2026-0017', v_clis(4), v_suc_cen, v_suc_lla, get_bici('ELE-004'), TRUNC(CURRENT_DATE) - 14 + 9/24, 6, NULL, 0, 95, 'Batería y motor', 350.00, 'Conector de batería dañado', v_usr_lupita, v_usr_tono, FALSE, v_id_rev_f3);
  add_simple_fin_res('R-2026-0018', v_clis(5), v_suc_lla, v_suc_lla, get_bici('URB-008'), TRUNC(CURRENT_DATE) - 10 + 10/24, 4, NULL, 0, 0, 'Luces y reflejantes', 90.00, 'Luz trasera rota', v_usr_tono, v_usr_tono, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0019', v_clis(6), v_suc_cen, v_suc_cen, get_bici('RUT-001'), TRUNC(CURRENT_DATE) - 9 + 8/24, 6, NULL, 0, 0, NULL, 0, NULL, v_usr_ximena, v_usr_ximena, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0020', v_clis(2), v_suc_jal, v_suc_jal, get_bici('URB-009'), TRUNC(CURRENT_DATE) - 7 + 10/24, 4, NULL, 0, 25, NULL, 0, NULL, v_usr_mateo, v_usr_mateo, FALSE, v_id_rev);
  add_simple_fin_res('R-2026-0021', v_clis(8), v_suc_lla, v_suc_cen, get_bici('TAN-003'), TRUNC(CURRENT_DATE) - 5 + 11/24, 3, NULL, 0, 0, NULL, 0, NULL, v_usr_tono, v_usr_lupita, FALSE, v_id_rev);

  FOR k IN 1..4 LOOP
    DECLARE
      v_bici_k  NUMBER(10);
      v_suc_k   NUMBER(10);
      v_emp_k   NUMBER(10);
      v_fol_k   VARCHAR2(20) := 'R-2026-00' || TO_CHAR(21 + k);
      v_tipo_k  NUMBER(10);
      v_tar_k   NUMBER(10);
      v_ph_k    NUMBER(8,2);
      v_pd_k    NUMBER(8,2);
      v_dep_k   NUMBER(8,2);
      v_sub_k   NUMBER(10,2);
      v_ant_k   NUMBER(10,2);
      v_ini_k   DATE := TRUNC(CURRENT_DATE) + 9/24;
      v_fin_k   DATE := TRUNC(CURRENT_DATE) + 16/24;
    BEGIN
      CASE k
        WHEN 1 THEN v_bici_k := get_bici('URB-006'); v_suc_k := v_suc_cen; v_emp_k := v_usr_lupita;
        WHEN 2 THEN v_bici_k := get_bici('MNT-002'); v_suc_k := v_suc_lla; v_emp_k := v_usr_tono;
        WHEN 3 THEN v_bici_k := get_bici('ELE-003'); v_suc_k := v_suc_cen; v_emp_k := v_usr_ximena;
        WHEN 4 THEN v_bici_k := get_bici('TAN-002'); v_suc_k := v_suc_jal; v_emp_k := v_usr_mateo;
      END CASE;

      SELECT b.id_tipo_bicicleta, tb.deposito_garantia, t.id_tarifa, t.precio_hora, t.precio_dia
        INTO v_tipo_k, v_dep_k, v_tar_k, v_ph_k, v_pd_k
        FROM bicicleta b
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
       WHERE b.id_bicicleta = v_bici_k;

      v_sub_k := LEAST(7 * v_ph_k, v_pd_k);
      v_ant_k := ROUND(v_sub_k * 0.30, 2);

      INSERT INTO reserva (
        folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, id_temporada,
        fecha_creacion, inicio_programado, fin_programado, estado, total_estimado,
        entrega_real, id_usuario_entrega
      ) VALUES (
        v_fol_k, v_clis(k + 2), v_suc_k, v_suc_k, NULL,
        v_ini_k - 2, v_ini_k, v_fin_k, 'EN_CURSO', v_sub_k,
        v_ini_k + 5/1440, v_emp_k
      ) RETURNING id_reserva INTO v_id_res;

      INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
      VALUES (v_id_res, v_bici_k, v_tar_k, v_ph_k, v_pd_k, 0, v_dep_k, v_sub_k);

      add_rev(v_bici_k, v_emp_k, v_id_res, 'ENTREGA', v_ini_k, 'Entrega en curso', NULL, NULL, v_id_rev, v_id_drev_f);

      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_ant, NULL, v_ini_k - 2, v_ant_k, 'TARJETA', '5511', 'Anticipo ' || v_fol_k);
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_sal, v_emp_k, v_ini_k + 5/1440, v_sub_k - v_ant_k, 'EFECTIVO', NULL, 'Saldo ' || v_fol_k);
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_dep, v_emp_k, v_ini_k + 5/1440, v_dep_k, 'TARJETA', '5511', 'Depósito ' || v_fol_k);
    END;
  END LOOP;

  FOR k IN 1..5 LOOP
    DECLARE
      v_bici_k  NUMBER(10);
      v_suc_k   NUMBER(10);
      v_fol_k   VARCHAR2(20) := 'R-2026-00' || TO_CHAR(25 + k);
      v_ini_k   DATE;
      v_fin_k   DATE;
      v_tar_k   NUMBER(10);
      v_ph_k    NUMBER(8,2);
      v_pd_k    NUMBER(8,2);
      v_dep_k   NUMBER(8,2);
      v_sub_k   NUMBER(10,2);
    BEGIN
      CASE k
        WHEN 1 THEN
          v_bici_k := get_bici('URB-005'); v_suc_k := v_suc_cen;
          v_ini_k := TO_DATE('2026-11-22 10:00','YYYY-MM-DD HH24:MI');
          v_fin_k := TO_DATE('2026-11-22 14:00','YYYY-MM-DD HH24:MI');
        WHEN 2 THEN
          v_bici_k := get_bici('URB-010'); v_suc_k := v_suc_jal;
          v_ini_k := TRUNC(CURRENT_DATE) + 4 + 10/24; v_fin_k := TRUNC(CURRENT_DATE) + 4 + 14/24;
        WHEN 3 THEN
          v_bici_k := get_bici('ELE-005'); v_suc_k := v_suc_lla;
          v_ini_k := TRUNC(CURRENT_DATE) + 5 + 9/24; v_fin_k := TRUNC(CURRENT_DATE) + 5 + 15/24;
        WHEN 4 THEN
          v_bici_k := get_bici('MNT-001'); v_suc_k := v_suc_cen;
          v_ini_k := TRUNC(CURRENT_DATE) + 6 + 9/24; v_fin_k := TRUNC(CURRENT_DATE) + 6 + 13/24;
        WHEN 5 THEN
          v_bici_k := get_bici('RUT-002'); v_suc_k := v_suc_lla;
          v_ini_k := TRUNC(CURRENT_DATE) + 7 + 8/24; v_fin_k := TRUNC(CURRENT_DATE) + 7 + 12/24;
      END CASE;

      SELECT tb.deposito_garantia, t.id_tarifa, t.precio_hora, t.precio_dia
        INTO v_dep_k, v_tar_k, v_ph_k, v_pd_k
        FROM bicicleta b
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
       WHERE b.id_bicicleta = v_bici_k;

      v_sub_k := ROUND(LEAST(ROUND((v_fin_k - v_ini_k) * 24) * v_ph_k, v_pd_k), 2);

      INSERT INTO reserva (folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, fecha_creacion, inicio_programado, fin_programado, estado, total_estimado)
      VALUES (v_fol_k, v_clis(k + 5), v_suc_k, v_suc_k, CURRENT_DATE - 1, v_ini_k, v_fin_k, 'CONFIRMADA', v_sub_k)
      RETURNING id_reserva INTO v_id_res;

      INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
      VALUES (v_id_res, v_bici_k, v_tar_k, v_ph_k, v_pd_k, 0, v_dep_k, v_sub_k);

      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_ant, NULL, CURRENT_DATE - 1, ROUND(v_sub_k * 0.30, 2), 'TARJETA', '1904', 'Anticipo ' || v_fol_k);
    END;
  END LOOP;

  FOR k IN 1..3 LOOP
    DECLARE
      v_bici_k NUMBER(10);
      v_suc_k  NUMBER(10);
      v_fol_k  VARCHAR2(20) := 'R-2026-00' || TO_CHAR(30 + k);
      v_ini_k  DATE := TRUNC(CURRENT_DATE) + (8 + k) + 10/24;
      v_fin_k  DATE := TRUNC(CURRENT_DATE) + (8 + k) + 14/24;
      v_tar_k  NUMBER(10);
      v_ph_k   NUMBER(8,2);
      v_pd_k   NUMBER(8,2);
      v_dep_k  NUMBER(8,2);
    BEGIN
      CASE k
        WHEN 1 THEN v_bici_k := get_bici('URB-002'); v_suc_k := v_suc_cen;
        WHEN 2 THEN v_bici_k := get_bici('INF-002'); v_suc_k := v_suc_lla;
        WHEN 3 THEN v_bici_k := get_bici('MNT-005'); v_suc_k := v_suc_jal;
      END CASE;

      SELECT tb.deposito_garantia, t.id_tarifa, t.precio_hora, t.precio_dia
        INTO v_dep_k, v_tar_k, v_ph_k, v_pd_k
        FROM bicicleta b
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
       WHERE b.id_bicicleta = v_bici_k;

      INSERT INTO reserva (folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, fecha_creacion, inicio_programado, fin_programado, estado, total_estimado)
      VALUES (v_fol_k, v_clis(k + 9), v_suc_k, v_suc_k, CURRENT_DATE, v_ini_k, v_fin_k, 'PENDIENTE_PAGO', 4 * v_ph_k)
      RETURNING id_reserva INTO v_id_res;

      INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
      VALUES (v_id_res, v_bici_k, v_tar_k, v_ph_k, v_pd_k, 0, v_dep_k, 4 * v_ph_k);
    END;
  END LOOP;

  FOR k IN 1..4 LOOP
    DECLARE
      v_bici_k NUMBER(10) := get_bici(CASE k WHEN 1 THEN 'URB-003' WHEN 2 THEN 'MNT-001' WHEN 3 THEN 'RUT-001' ELSE 'ELE-001' END);
      v_fol_k  VARCHAR2(20) := 'R-2026-00' || TO_CHAR(33 + k);
      v_ini_k  DATE := DATE '2026-10-05' + (k * 4) + 10/24;
      v_fin_k  DATE := v_ini_k + 4/24;
      v_tar_k  NUMBER(10);
      v_ph_k   NUMBER(8,2);
      v_pd_k   NUMBER(8,2);
      v_dep_k  NUMBER(8,2);
      v_sub_k  NUMBER(10,2);
      v_ant_k  NUMBER(10,2);
    BEGIN
      SELECT tb.deposito_garantia, t.id_tarifa, t.precio_hora, t.precio_dia
        INTO v_dep_k, v_tar_k, v_ph_k, v_pd_k
        FROM bicicleta b
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
       WHERE b.id_bicicleta = v_bici_k;

      v_sub_k := 4 * v_ph_k;
      v_ant_k := ROUND(v_sub_k * 0.30, 2);

      INSERT INTO reserva (folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, fecha_creacion, inicio_programado, fin_programado, estado, total_estimado)
      VALUES (v_fol_k, v_clis(k + 1), v_suc_cen, v_suc_cen, v_ini_k - 5, v_ini_k, v_fin_k, 'CANCELADA', v_sub_k)
      RETURNING id_reserva INTO v_id_res;

      INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
      VALUES (v_id_res, v_bici_k, v_tar_k, v_ph_k, v_pd_k, 0, v_dep_k, v_sub_k);

      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_ant, NULL, v_ini_k - 5, v_ant_k, 'TRANSFERENCIA', NULL, 'Anticipo ' || v_fol_k);

      IF k <= 2 THEN
        INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
        VALUES (v_id_res, v_cp_reem, v_usr_lupita, v_ini_k - 2, v_ant_k, 'TRANSFERENCIA', NULL, 'Reembolso 100% ' || v_fol_k);
      ELSE
        INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
        VALUES (v_id_res, v_cp_reem, v_usr_lupita, v_ini_k - 6/24, ROUND(v_ant_k * 0.50, 2), 'TRANSFERENCIA', NULL, 'Reembolso 50% ' || v_fol_k);
        INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
        VALUES (v_id_res, v_cp_pen, v_usr_lupita, v_ini_k - 6/24, v_ant_k - ROUND(v_ant_k * 0.50, 2), 'TRANSFERENCIA', NULL, 'Penalización 50% ' || v_fol_k);
      END IF;
    END;
  END LOOP;

  FOR k IN 1..2 LOOP
    DECLARE
      v_bici_k NUMBER(10) := get_bici(CASE k WHEN 1 THEN 'URB-007' ELSE 'TAN-001' END);
      v_fol_k  VARCHAR2(20) := 'R-2026-00' || TO_CHAR(37 + k);
      v_ini_k  DATE := DATE '2026-10-25' + (k * 3) + 9/24;
      v_fin_k  DATE := v_ini_k + 4/24;
      v_tar_k  NUMBER(10);
      v_ph_k   NUMBER(8,2);
      v_pd_k   NUMBER(8,2);
      v_dep_k  NUMBER(8,2);
      v_sub_k  NUMBER(10,2);
      v_ant_k  NUMBER(10,2);
    BEGIN
      SELECT tb.deposito_garantia, t.id_tarifa, t.precio_hora, t.precio_dia
        INTO v_dep_k, v_tar_k, v_ph_k, v_pd_k
        FROM bicicleta b
        JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
        JOIN tarifa t ON t.id_tipo_bicicleta = tb.id_tipo_bicicleta AND t.vigente_hasta IS NULL
       WHERE b.id_bicicleta = v_bici_k;

      v_sub_k := 4 * v_ph_k;
      v_ant_k := ROUND(v_sub_k * 0.30, 2);

      INSERT INTO reserva (folio, id_cliente, id_sucursal_recogida, id_sucursal_devolucion, fecha_creacion, inicio_programado, fin_programado, estado, total_estimado)
      VALUES (v_fol_k, v_clis(k + 7), v_suc_lla, v_suc_lla, v_ini_k - 3, v_ini_k, v_fin_k, 'NO_PRESENTADA', v_sub_k)
      RETURNING id_reserva INTO v_id_res;

      INSERT INTO detalle_reserva (id_reserva, id_bicicleta, id_tarifa, precio_hora_aplicado, precio_dia_aplicado, porcentaje_temporada_aplicado, deposito_aplicado, subtotal)
      VALUES (v_id_res, v_bici_k, v_tar_k, v_ph_k, v_pd_k, 0, v_dep_k, v_sub_k);

      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_ant, NULL, v_ini_k - 3, v_ant_k, 'TARJETA', '3390', 'Anticipo ' || v_fol_k);
      INSERT INTO pago (id_reserva, id_concepto_pago, id_usuario, fecha_hora, monto, metodo, ultimos4_tarjeta, referencia)
      VALUES (v_id_res, v_cp_pen, NULL, v_ini_k + 65/1440, v_ant_k, 'TARJETA', '3390', 'Retención no presentada ' || v_fol_k);
    END;
  END LOOP;

  add_rev(get_bici('URB-001'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 4,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-002'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 5,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-003'), v_usr_ximena, NULL, 'PERIODICA', CURRENT_DATE - 6,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-005'), v_usr_ximena, NULL, 'PERIODICA', CURRENT_DATE - 7,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('MNT-001'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 8,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('ELE-001'), v_usr_ximena, NULL, 'PERIODICA', CURRENT_DATE - 9,  'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('ELE-002'), v_usr_tono,   NULL, 'PERIODICA', CURRENT_DATE - 10, 'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('RUT-001'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 11, 'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('RUT-004'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 3,  'Cadena fracturada en prueba de banco', 'Cadena', NULL, v_id_rev_f4, v_id_drev_f);
  add_rev(get_bici('TAN-001'), v_usr_ximena, NULL, 'PERIODICA', CURRENT_DATE - 12, 'Revisión quincenal OK', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-004'), v_usr_tono,   NULL, 'PERIODICA', CURRENT_DATE - 22, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-007'), v_usr_tono,   NULL, 'PERIODICA', CURRENT_DATE - 25, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('URB-009'), v_usr_mateo,  NULL, 'PERIODICA', CURRENT_DATE - 28, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('MNT-003'), v_usr_mateo,  NULL, 'PERIODICA', CURRENT_DATE - 30, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('RUT-002'), v_usr_tono,   NULL, 'PERIODICA', CURRENT_DATE - 32, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);
  add_rev(get_bici('INF-001'), v_usr_lupita, NULL, 'PERIODICA', CURRENT_DATE - 35, 'Revisión anterior', NULL, NULL, v_id_rev, v_id_drev_f);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'), v_id_rev_f1, v_usr_tono, 'Reemplazo de balatas, cable y ajuste de freno trasero', 180.00, TO_DATE('2026-11-01 15:30','YYYY-MM-DD HH24:MI'), NULL, NULL)
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Juego de balatas V-Brake', 1, 95.00);
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Chicote de freno acero inox', 1, 45.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'RUT-004'), v_id_rev_f4, v_usr_lupita, 'Sustitución de cadena de 8 velocidades y ajuste de piñón', 220.00, CURRENT_DATE - 3, NULL, NULL)
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Cadena KMC 8v', 1, 290.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'MNT-003'), v_id_rev_f2, v_usr_mateo, 'Cambio de desviador trasero y calibración de cambios', 260.00, CURRENT_DATE - 18, CURRENT_DATE - 16, 'DISPONIBLE')
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Desviador trasero Shimano Tourney', 1, 380.00);
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Cable de cambios', 1, 50.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'ELE-004'), v_id_rev_f3, v_usr_adm, 'Sustitución de arnés y conector de batería', 400.00, CURRENT_DATE - 14, CURRENT_DATE - 11, 'DISPONIBLE')
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Conector waterproof 48V', 1, 420.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-002'), NULL, v_usr_lupita, 'Servicio mayor preventivo: rodamientos y centrado de rines', 250.00, DATE '2026-09-01', DATE '2026-09-03', 'DISPONIBLE')
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Baleros eje central', 2, 65.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'TAN-004'), NULL, v_usr_adm, 'Evaluación estructural: fisura en cuadro principal sin refacción inmediata', 300.00, DATE '2026-09-15', DATE '2026-09-18', 'FUERA_SERVICIO')
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Kit líquido penetrante inspección', 1, 150.00);

  INSERT INTO orden_mantenimiento (id_bicicleta, id_revision, id_usuario_responsable, descripcion_trabajo, costo_mano_obra, fecha_inicio, fecha_fin, resultado_cierre)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'INF-003'), NULL, v_usr_adm, 'Daño severo en horquilla y cuadro; dictamen de baja definitiva', 120.00, DATE '2026-08-10', DATE '2026-08-12', 'BAJA')
  RETURNING id_orden_mantenimiento INTO v_id_orden;
  INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario) VALUES (v_id_orden, 'Insumos de diagnóstico', 1, 40.00);

  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'), v_est_disp, v_est_res,  TO_DATE('2026-10-28 18:42','YYYY-MM-DD HH24:MI'), 'Reserva R-2026-0147', v_usr_lupita);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'), v_est_res,  v_est_ren,  TO_DATE('2026-11-01 09:05','YYYY-MM-DD HH24:MI'), 'Entrega de reserva R-2026-0147', v_usr_lupita);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'), v_est_ren,  v_est_rev,  TO_DATE('2026-11-01 14:55','YYYY-MM-DD HH24:MI'), 'Recepción en El Llano para checklist', v_usr_tono);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-011'), v_est_rev,  v_est_man,  TO_DATE('2026-11-01 15:00','YYYY-MM-DD HH24:MI'), 'Falla detectada en freno trasero (RN-14)', v_usr_tono);

  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'RUT-004'), v_est_disp, v_est_man,  CURRENT_DATE - 3, 'Falla en cadena durante revisión periódica', v_usr_lupita);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'MNT-003'), v_est_ren,  v_est_man,  CURRENT_DATE - 18, 'Falla en cambios en devolución R-2026-0016', v_usr_lupita);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'MNT-003'), v_est_man,  v_est_disp, CURRENT_DATE - 16, 'Cierre de orden de mantenimiento', v_usr_mateo);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'ELE-004'), v_est_ren,  v_est_man,  CURRENT_DATE - 14, 'Falla en conector de batería R-2026-0017', v_usr_tono);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'ELE-004'), v_est_man,  v_est_disp, CURRENT_DATE - 11, 'Cierre de orden de mantenimiento', v_usr_adm);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'TAN-004'), v_est_disp, v_est_man,  DATE '2026-09-15', 'Ingreso a taller por fisura en cuadro', v_usr_adm);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'TAN-004'), v_est_man,  v_est_fs,   DATE '2026-09-18', 'Dictamen fuera de servicio', v_usr_adm);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'INF-003'), v_est_disp, v_est_man,  DATE '2026-08-10', 'Ingreso a taller por daño en horquilla', v_usr_adm);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'INF-003'), v_est_man,  v_est_baja, DATE '2026-08-12', 'Baja definitiva del inventario', v_usr_adm);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'MNT-004'), v_est_disp, v_est_rev,  CURRENT_DATE - 1, 'En revisión preventiva de mostrador', v_usr_tono);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-005'), v_est_disp, v_est_res,  CURRENT_DATE - 1, 'Reserva R-2026-0026', v_usr_lupita);
  INSERT INTO historial_bicicleta (id_bicicleta, id_estado_anterior, id_estado_nuevo, fecha_hora, motivo, id_usuario)
  VALUES ((SELECT id_bicicleta FROM bicicleta WHERE codigo_interno = 'URB-006'), v_est_res,  v_est_ren,  TRUNC(CURRENT_DATE) + 9/24, 'Entrega de reserva R-2026-0022', v_usr_lupita);
END;
/

BEGIN
  EXECUTE IMMEDIATE 'ALTER TRIGGER trg_bicicleta_historial ENABLE';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/

BEGIN
  EXECUTE IMMEDIATE 'ALTER TRIGGER trg_detalle_rev_falla ENABLE';
EXCEPTION WHEN OTHERS THEN NULL;
END;
/

COMMIT;

SELECT 'reserva' AS tabla, COUNT(*) AS filas FROM reserva
UNION ALL SELECT 'detalle_reserva', COUNT(*) FROM detalle_reserva
UNION ALL SELECT 'revision', COUNT(*) FROM revision
UNION ALL SELECT 'detalle_revision', COUNT(*) FROM detalle_revision
UNION ALL SELECT 'orden_mantenimiento', COUNT(*) FROM orden_mantenimiento
UNION ALL SELECT 'pago', COUNT(*) FROM pago
UNION ALL SELECT 'historial_bicicleta', COUNT(*) FROM historial_bicicleta;