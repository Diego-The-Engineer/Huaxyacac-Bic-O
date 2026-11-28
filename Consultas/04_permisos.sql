SET DEFINE OFF

GRANT SELECT, INSERT, UPDATE ON rol TO bici_app;
GRANT SELECT, INSERT, UPDATE ON usuario TO bici_app;
GRANT SELECT, INSERT, UPDATE ON pais TO bici_app;
GRANT SELECT, INSERT, UPDATE ON tipo_identificacion TO bici_app;
GRANT SELECT, INSERT, UPDATE ON cliente TO bici_app;
GRANT SELECT, INSERT, UPDATE ON contacto_emergencia TO bici_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON identificacion_cliente TO bici_app;
GRANT SELECT, INSERT, UPDATE ON region TO bici_app;
GRANT SELECT, INSERT, UPDATE ON sucursal TO bici_app;
GRANT SELECT, INSERT, UPDATE ON empleado TO bici_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON horario TO bici_app;
GRANT SELECT, INSERT, UPDATE ON tipo_bicicleta TO bici_app;
GRANT SELECT, INSERT, UPDATE ON estado_bicicleta TO bici_app;
GRANT SELECT, INSERT, UPDATE ON tarifa TO bici_app;
GRANT SELECT, INSERT, UPDATE ON bicicleta TO bici_app;
GRANT SELECT, INSERT, UPDATE ON bicicleta_electrica TO bici_app;
GRANT SELECT, INSERT ON historial_bicicleta TO bici_app;
GRANT SELECT, INSERT, UPDATE ON temporada TO bici_app;
GRANT SELECT, INSERT, UPDATE ON reserva TO bici_app;
GRANT SELECT, INSERT, UPDATE ON detalle_reserva TO bici_app;
GRANT SELECT, INSERT, UPDATE ON punto_inspeccion TO bici_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON punto_inspeccion_tipo TO bici_app;
GRANT SELECT, INSERT, UPDATE ON revision TO bici_app;
GRANT SELECT, INSERT, UPDATE ON detalle_revision TO bici_app;
GRANT SELECT, INSERT, UPDATE ON orden_mantenimiento TO bici_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON refaccion_mantenimiento TO bici_app;
GRANT SELECT, INSERT ON cargo TO bici_app;
GRANT SELECT, INSERT, UPDATE ON concepto_pago TO bici_app;
GRANT SELECT, INSERT ON pago TO bici_app;

GRANT SELECT ON v_inventario_actual TO bici_app;
GRANT SELECT ON v_resumen_reservas TO bici_app;
GRANT SELECT ON v_alerta_revision_periodica TO bici_app;

GRANT SELECT ON seq_folio_reserva TO bici_app;

GRANT EXECUTE ON pkg_contexto TO bici_app;
GRANT EXECUTE ON fn_calcular_costo TO bici_app;
GRANT EXECUTE ON fn_calcular_recargo TO bici_app;
GRANT EXECUTE ON fn_id_temporada TO bici_app;
GRANT EXECUTE ON fn_id_tarifa_vigente TO bici_app;
GRANT EXECUTE ON fn_dentro_horario TO bici_app;
GRANT EXECUTE ON sp_crear_reserva TO bici_app;
GRANT EXECUTE ON sp_registrar_anticipo TO bici_app;
GRANT EXECUTE ON sp_cancelar_reserva TO bici_app;
GRANT EXECUTE ON sp_registrar_entrega TO bici_app;
GRANT EXECUTE ON sp_registrar_cargo_dano TO bici_app;
GRANT EXECUTE ON sp_registrar_devolucion TO bici_app;
GRANT EXECUTE ON sp_marcar_no_presentadas TO bici_app;
GRANT EXECUTE ON sp_cambiar_estado_bicicleta TO bici_app;
GRANT EXECUTE ON sp_abrir_orden_mantenimiento TO bici_app;
GRANT EXECUTE ON sp_cerrar_mantenimiento TO bici_app;
GRANT EXECUTE ON sp_cambiar_tarifa TO bici_app;