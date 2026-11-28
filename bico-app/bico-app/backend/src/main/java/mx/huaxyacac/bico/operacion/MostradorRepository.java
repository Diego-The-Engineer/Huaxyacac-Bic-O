package mx.huaxyacac.bico.operacion;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import mx.huaxyacac.bico.operacion.MostradorDtos.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class MostradorRepository {

    public record ReservaHeaderRow(
            Long idReserva,
            String folio,
            String estado,
            LocalDateTime inicioProgramado,
            LocalDateTime finProgramado,
            LocalDateTime entregaReal,
            LocalDateTime devolucionReal,
            Long idSucursalRecogida,
            String sucursalRecogida,
            Long idSucursalDevolucion,
            String sucursalDevolucion,
            String sucursalDevolucionReal,
            Long idCliente,
            String clienteNombre,
            String clienteCorreo,
            String clienteTelefono,
            String tipoIdentificacion,
            String numeroIdentificacion,
            String contactoEmergencia,
            BigDecimal totalEstimado
    ) {}

    private final JdbcTemplate jdbc;

    public MostradorRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** JR-12: Agenda del día por sucursal (entregas CONFIRMADA y recepciones EN_CURSO). */
    public List<AgendaReservaDto> consultarAgenda(Long idSucursal, LocalDate fecha) {
        String fechaIso = fecha.toString();
        String sql = """
                SELECT r.id_reserva,
                       r.folio,
                       r.estado,
                       r.inicio_programado,
                       r.fin_programado,
                       r.entrega_real,
                       r.devolucion_real,
                       u.nombres || ' ' || u.apellidos AS cliente,
                       u.correo AS correo_cliente,
                       sr.nombre AS sucursal_recogida,
                       sd.nombre AS sucursal_devolucion,
                       (SELECT COUNT(*) FROM detalle_reserva dr WHERE dr.id_reserva = r.id_reserva) AS num_bicicletas,
                       r.total_estimado,
                       NVL((SELECT SUM(p.monto) FROM pago p WHERE p.id_reserva = r.id_reserva), 0) AS pagado,
                       CASE
                         WHEN r.estado = 'CONFIRMADA' AND r.id_sucursal_recogida = ? THEN 'ENTREGA'
                         WHEN r.estado = 'EN_CURSO' AND r.id_sucursal_devolucion = ? THEN 'DEVOLUCION'
                         ELSE 'ACTIVA_SUCURSAL'
                       END AS tipo_operacion
                  FROM reserva r
                  JOIN cliente c ON c.id_cliente = r.id_cliente
                  JOIN usuario u ON u.id_usuario = c.id_usuario
                  JOIN sucursal sr ON sr.id_sucursal = r.id_sucursal_recogida
                  JOIN sucursal sd ON sd.id_sucursal = r.id_sucursal_devolucion
                 WHERE r.estado IN ('CONFIRMADA', 'EN_CURSO')
                   AND (
                        (r.estado = 'CONFIRMADA' AND r.id_sucursal_recogida = ? AND TRUNC(r.inicio_programado) = TO_DATE(?, 'YYYY-MM-DD'))
                     OR (r.estado = 'EN_CURSO' AND r.id_sucursal_devolucion = ? AND TRUNC(r.fin_programado) = TO_DATE(?, 'YYYY-MM-DD'))
                     OR (r.estado = 'EN_CURSO' AND (r.id_sucursal_recogida = ? OR r.id_sucursal_devolucion = ?) AND TRUNC(r.fin_programado) < TO_DATE(?, 'YYYY-MM-DD'))
                   )
                 ORDER BY r.inicio_programado ASC
                """;

        return jdbc.query(
                sql,
                ps -> {
                    ps.setLong(1, idSucursal);
                    ps.setLong(2, idSucursal);
                    ps.setLong(3, idSucursal);
                    ps.setString(4, fechaIso);
                    ps.setLong(5, idSucursal);
                    ps.setString(6, fechaIso);
                    ps.setLong(7, idSucursal);
                    ps.setLong(8, idSucursal);
                    ps.setString(9, fechaIso);
                },
                (rs, i) -> {
                    Timestamp ent = rs.getTimestamp("entrega_real");
                    Timestamp dev = rs.getTimestamp("devolucion_real");
                    return new AgendaReservaDto(
                            rs.getLong("id_reserva"),
                            rs.getString("folio"),
                            rs.getString("estado"),
                            rs.getTimestamp("inicio_programado").toLocalDateTime(),
                            rs.getTimestamp("fin_programado").toLocalDateTime(),
                            ent != null ? ent.toLocalDateTime() : null,
                            dev != null ? dev.toLocalDateTime() : null,
                            rs.getString("cliente"),
                            rs.getString("correo_cliente"),
                            rs.getString("sucursal_recogida"),
                            rs.getString("sucursal_devolucion"),
                            rs.getLong("num_bicicletas"),
                            rs.getBigDecimal("total_estimado"),
                            rs.getBigDecimal("pagado"),
                            rs.getString("tipo_operacion")
                    );
                }
        );
    }

    public Optional<ReservaHeaderRow> buscarReservaPorFolio(String folio) {
        String sql = """
                SELECT r.id_reserva,
                       r.folio,
                       r.estado,
                       r.inicio_programado,
                       r.fin_programado,
                       r.entrega_real,
                       r.devolucion_real,
                       r.id_sucursal_recogida,
                       sr.nombre AS sucursal_recogida,
                       r.id_sucursal_devolucion,
                       sd.nombre AS sucursal_devolucion,
                       sdr.nombre AS sucursal_devolucion_real,
                       c.id_cliente,
                       u.nombres || ' ' || u.apellidos AS cliente_nombre,
                       u.correo AS cliente_correo,
                       u.telefono AS cliente_telefono,
                       (SELECT ti.nombre
                          FROM identificacion_cliente ic
                          JOIN tipo_identificacion ti ON ti.id_tipo_identificacion = ic.id_tipo_identificacion
                         WHERE ic.id_cliente = c.id_cliente
                         ORDER BY CASE WHEN ic.es_principal = 'S' THEN 0 ELSE 1 END, ic.id_identificacion
                         FETCH FIRST 1 ROWS ONLY) AS tipo_identificacion,
                       (SELECT ic.numero_identificacion
                          FROM identificacion_cliente ic
                         WHERE ic.id_cliente = c.id_cliente
                         ORDER BY CASE WHEN ic.es_principal = 'S' THEN 0 ELSE 1 END, ic.id_identificacion
                         FETCH FIRST 1 ROWS ONLY) AS numero_identificacion,
                       (SELECT ce.nombre || NVL(' ' || ce.apellidos, '') || ' (' || ce.parentesco || ' · ' || ce.telefono || ')'
                          FROM contacto_emergencia ce
                         WHERE ce.id_cliente = c.id_cliente
                         FETCH FIRST 1 ROWS ONLY) AS contacto_emergencia,
                       r.total_estimado
                  FROM reserva r
                  JOIN cliente c ON c.id_cliente = r.id_cliente
                  JOIN usuario u ON u.id_usuario = c.id_usuario
                  JOIN sucursal sr ON sr.id_sucursal = r.id_sucursal_recogida
                  JOIN sucursal sd ON sd.id_sucursal = r.id_sucursal_devolucion
                  LEFT JOIN sucursal sdr ON sdr.id_sucursal = r.id_sucursal_devolucion_real
                 WHERE UPPER(r.folio) = UPPER(?)
                """;

        return jdbc.query(sql, (rs, i) -> {
            Timestamp ent = rs.getTimestamp("entrega_real");
            Timestamp dev = rs.getTimestamp("devolucion_real");
            return new ReservaHeaderRow(
                    rs.getLong("id_reserva"),
                    rs.getString("folio"),
                    rs.getString("estado"),
                    rs.getTimestamp("inicio_programado").toLocalDateTime(),
                    rs.getTimestamp("fin_programado").toLocalDateTime(),
                    ent != null ? ent.toLocalDateTime() : null,
                    dev != null ? dev.toLocalDateTime() : null,
                    rs.getLong("id_sucursal_recogida"),
                    rs.getString("sucursal_recogida"),
                    rs.getLong("id_sucursal_devolucion"),
                    rs.getString("sucursal_devolucion"),
                    rs.getString("sucursal_devolucion_real"),
                    rs.getLong("id_cliente"),
                    rs.getString("cliente_nombre"),
                    rs.getString("cliente_correo"),
                    rs.getString("cliente_telefono"),
                    rs.getString("tipo_identificacion"),
                    rs.getString("numero_identificacion"),
                    rs.getString("contacto_emergencia"),
                    rs.getBigDecimal("total_estimado")
            );
        }, folio.trim()).stream().findFirst();
    }

    public List<PuntoInspeccionDto> listarPuntosPorTipo(Long idTipoBicicleta) {
        String sql = """
                SELECT pi.id_punto_inspeccion,
                       pi.nombre,
                       pi.descripcion
                  FROM punto_inspeccion_tipo pit
                  JOIN punto_inspeccion pi ON pi.id_punto_inspeccion = pit.id_punto_inspeccion
                 WHERE pit.id_tipo_bicicleta = ?
                 ORDER BY pi.id_punto_inspeccion
                """;
        return jdbc.query(sql, (rs, i) -> new PuntoInspeccionDto(
                rs.getLong("id_punto_inspeccion"),
                rs.getString("nombre"),
                rs.getString("descripcion")
        ), idTipoBicicleta);
    }

    public List<BiciReservaMostradorDto> listarBicicletasDeReserva(Long idReserva) {
        String sql = """
                SELECT dr.id_detalle_reserva,
                       b.id_bicicleta,
                       b.codigo_interno,
                       b.numero_serie,
                       tb.id_tipo_bicicleta,
                       tb.nombre AS tipo_nombre,
                       tb.es_electrica,
                       b.marca,
                       b.modelo,
                       b.color,
                       b.talla_cuadro,
                       eb.id_estado_bicicleta,
                       eb.nombre AS estado_nombre,
                       eb.permite_renta,
                       dr.deposito_aplicado,
                       dr.subtotal
                  FROM detalle_reserva dr
                  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
                  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
                  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
                 WHERE dr.id_reserva = ?
                 ORDER BY dr.id_detalle_reserva
                """;

        return jdbc.query(sql, (rs, i) -> {
            Long idTipo = rs.getLong("id_tipo_bicicleta");
            return new BiciReservaMostradorDto(
                    rs.getLong("id_detalle_reserva"),
                    rs.getLong("id_bicicleta"),
                    rs.getString("codigo_interno"),
                    rs.getString("numero_serie"),
                    idTipo,
                    rs.getString("tipo_nombre"),
                    "S".equalsIgnoreCase(rs.getString("es_electrica")),
                    rs.getString("marca"),
                    rs.getString("modelo"),
                    rs.getString("color"),
                    rs.getString("talla_cuadro"),
                    rs.getLong("id_estado_bicicleta"),
                    rs.getString("estado_nombre"),
                    "S".equalsIgnoreCase(rs.getString("permite_renta")),
                    rs.getBigDecimal("deposito_aplicado"),
                    rs.getBigDecimal("subtotal"),
                    listarPuntosPorTipo(idTipo)
            );
        }, idReserva);
    }

    public List<BiciReemplazoDto> listarReemplazosDisponibles(Long idReserva, Long idTipoBicicleta, Long idSucursal,
                                                             LocalDateTime inicio, LocalDateTime fin) {
        String sql = """
                SELECT b.id_bicicleta,
                       b.codigo_interno,
                       b.marca,
                       b.modelo,
                       b.color,
                       b.talla_cuadro
                  FROM bicicleta b
                  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
                 WHERE b.id_tipo_bicicleta = ?
                   AND b.id_sucursal_actual = ?
                   AND eb.permite_renta = 'S'
                   AND b.id_bicicleta NOT IN (
                       SELECT dr2.id_bicicleta FROM detalle_reserva dr2 WHERE dr2.id_reserva = ?
                   )
                   AND NOT EXISTS (
                       SELECT 1
                         FROM detalle_reserva dr3
                         JOIN reserva r3 ON r3.id_reserva = dr3.id_reserva
                        WHERE dr3.id_bicicleta = b.id_bicicleta
                          AND r3.id_reserva <> ?
                          AND r3.estado IN ('PENDIENTE_PAGO', 'CONFIRMADA', 'EN_CURSO')
                          AND r3.inicio_programado < ?
                          AND r3.fin_programado > ?
                   )
                 ORDER BY b.codigo_interno
                """;

        return jdbc.query(sql, (rs, i) -> new BiciReemplazoDto(
                rs.getLong("id_bicicleta"),
                rs.getString("codigo_interno"),
                rs.getString("marca"),
                rs.getString("modelo"),
                rs.getString("color"),
                rs.getString("talla_cuadro")
        ), idTipoBicicleta, idSucursal, idReserva, idReserva, Timestamp.valueOf(fin), Timestamp.valueOf(inicio));
    }

    public void reemplazarBicicletaEnDetalle(Long idDetalleReserva, Long idReserva, Long idBicicletaNueva) {
        jdbc.update("""
                UPDATE detalle_reserva
                   SET id_bicicleta = ?
                 WHERE id_detalle_reserva = ?
                   AND id_reserva = ?
                """, idBicicletaNueva, idDetalleReserva, idReserva);
    }

    public List<RevisionMostradorDto> listarRevisionesDeReserva(Long idReserva) {
        String sql = """
                SELECT rev.id_revision,
                       rev.id_bicicleta,
                       b.codigo_interno,
                       rev.tipo_revision,
                       rev.fecha_hora,
                       rev.resultado_general,
                       rev.observaciones
                  FROM revision rev
                  JOIN bicicleta b ON b.id_bicicleta = rev.id_bicicleta
                 WHERE rev.id_reserva = ?
                 ORDER BY rev.fecha_hora DESC, rev.id_revision DESC
                """;

        return jdbc.query(sql, (rs, i) -> {
            Long idRev = rs.getLong("id_revision");
            return new RevisionMostradorDto(
                    idRev,
                    rs.getLong("id_bicicleta"),
                    rs.getString("codigo_interno"),
                    rs.getString("tipo_revision"),
                    rs.getTimestamp("fecha_hora").toLocalDateTime(),
                    rs.getString("resultado_general"),
                    rs.getString("observaciones"),
                    listarDetallesRevision(idRev)
            );
        }, idReserva);
    }

    private List<DetalleRevisionItemDto> listarDetallesRevision(Long idRevision) {
        String sql = """
                SELECT d.id_detalle_revision,
                       d.id_punto_inspeccion,
                       pi.nombre AS punto_nombre,
                       d.resultado,
                       d.comentario
                  FROM detalle_revision d
                  JOIN punto_inspeccion pi ON pi.id_punto_inspeccion = d.id_punto_inspeccion
                 WHERE d.id_revision = ?
                 ORDER BY d.id_detalle_revision
                """;
        return jdbc.query(sql, (rs, i) -> new DetalleRevisionItemDto(
                rs.getLong("id_detalle_revision"),
                rs.getLong("id_punto_inspeccion"),
                rs.getString("punto_nombre"),
                rs.getString("resultado"),
                rs.getString("comentario")
        ), idRevision);
    }

    public List<CargoMostradorDto> listarCargosDeReserva(Long idReserva) {
        String sql = """
                SELECT c.id_cargo,
                       c.id_detalle_reserva,
                       b.codigo_interno,
                       c.tipo,
                       c.minutos_retraso,
                       c.descripcion,
                       c.monto,
                       c.fecha_hora
                  FROM cargo c
                  JOIN detalle_reserva dr ON dr.id_detalle_reserva = c.id_detalle_reserva
                  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
                 WHERE dr.id_reserva = ?
                 ORDER BY c.id_cargo
                """;
        return jdbc.query(sql, (rs, i) -> new CargoMostradorDto(
                rs.getLong("id_cargo"),
                rs.getLong("id_detalle_reserva"),
                rs.getString("codigo_interno"),
                rs.getString("tipo"),
                (Integer) rs.getObject("minutos_retraso", Integer.class),
                rs.getString("descripcion"),
                rs.getBigDecimal("monto"),
                rs.getTimestamp("fecha_hora").toLocalDateTime()
        ), idReserva);
    }

    public List<PagoMostradorDto> listarPagosDeReserva(Long idReserva) {
        String sql = """
                SELECT p.id_pago,
                       NVL(cp.nombre, 'PAGO') AS concepto,
                       p.monto,
                       p.metodo,
                       p.ultimos4_tarjeta,
                       p.referencia,
                       p.fecha_hora
                  FROM pago p
                  LEFT JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
                 WHERE p.id_reserva = ?
                 ORDER BY p.id_pago
                """;
        return jdbc.query(sql, (rs, i) -> new PagoMostradorDto(
                rs.getLong("id_pago"),
                rs.getString("concepto"),
                rs.getBigDecimal("monto"),
                rs.getString("metodo"),
                rs.getString("ultimos4_tarjeta"),
                rs.getString("referencia"),
                rs.getTimestamp("fecha_hora").toLocalDateTime()
        ), idReserva);
    }

    public Long insertarRevision(Long idBicicleta, Long idUsuario, Long idReserva,
                                 String tipoRevision, String observaciones, String resultadoGeneral) {
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            var ps = con.prepareStatement("""
                    INSERT INTO revision (id_bicicleta, id_usuario, id_reserva, tipo_revision, fecha_hora, observaciones, resultado_general)
                    VALUES (?, ?, ?, ?, CURRENT_DATE, ?, ?)
                    """, new String[]{"id_revision"});
            ps.setLong(1, idBicicleta);
            ps.setLong(2, idUsuario);
            ps.setLong(3, idReserva);
            ps.setString(4, tipoRevision);
            ps.setString(5, observaciones != null && !observaciones.isBlank() ? observaciones.trim() : null);
            ps.setString(6, resultadoGeneral);
            return ps;
        }, kh);
        Number key = kh.getKey();
        return key != null ? key.longValue() : null;
    }

    public Long insertarDetalleRevision(Long idRevision, Long idPuntoInspeccion, String resultado, String comentario) {
        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            var ps = con.prepareStatement("""
                    INSERT INTO detalle_revision (id_revision, id_punto_inspeccion, resultado, comentario)
                    VALUES (?, ?, ?, ?)
                    """, new String[]{"id_detalle_revision"});
            ps.setLong(1, idRevision);
            ps.setLong(2, idPuntoInspeccion);
            ps.setString(3, resultado);
            ps.setString(4, comentario != null && !comentario.isBlank() ? comentario.trim() : null);
            return ps;
        }, kh);
        Number key = kh.getKey();
        return key != null ? key.longValue() : null;
    }

    public void llamarSpRegistrarEntrega(Long idReserva, Long idUsuario,
                                         String metodoSaldo, String metodoDep,
                                         String ultimos4Saldo, String ultimos4Dep) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbc)
                .withProcedureName("SP_REGISTRAR_ENTREGA")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ID_RESERVA", Types.NUMERIC),
                        new SqlParameter("P_ID_USUARIO", Types.NUMERIC),
                        new SqlParameter("P_METODO_SALDO", Types.VARCHAR),
                        new SqlParameter("P_METODO_DEP", Types.VARCHAR),
                        new SqlParameter("P_ULTIMOS4_SALDO", Types.CHAR),
                        new SqlParameter("P_ULTIMOS4_DEP", Types.CHAR)
                );

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("P_ID_RESERVA", idReserva)
                .addValue("P_ID_USUARIO", idUsuario)
                .addValue("P_METODO_SALDO", metodoSaldo)
                .addValue("P_METODO_DEP", metodoDep)
                .addValue("P_ULTIMOS4_SALDO", "TARJETA".equals(metodoSaldo) ? ultimos4Saldo : null, Types.CHAR)
                .addValue("P_ULTIMOS4_DEP", "TARJETA".equals(metodoDep) ? ultimos4Dep : null, Types.CHAR);

        call.execute(params);
    }

    public void llamarSpRegistrarCargoDano(Long idDetalleReserva, Long idDetalleRevision,
                                           String descripcion, BigDecimal monto) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbc)
                .withProcedureName("SP_REGISTRAR_CARGO_DANO")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ID_DETALLE_RESERVA", Types.NUMERIC),
                        new SqlParameter("P_ID_DETALLE_REVISION", Types.NUMERIC),
                        new SqlParameter("P_DESCRIPCION", Types.VARCHAR),
                        new SqlParameter("P_MONTO", Types.NUMERIC)
                );

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("P_ID_DETALLE_RESERVA", idDetalleReserva)
                .addValue("P_ID_DETALLE_REVISION", idDetalleRevision, Types.NUMERIC)
                .addValue("P_DESCRIPCION", descripcion.trim())
                .addValue("P_MONTO", monto);

        call.execute(params);
    }

    public void llamarSpRegistrarDevolucion(Long idReserva, Long idSucursalDevReal, Long idUsuario,
                                            String metodoLiquidacion, LocalDateTime devolucionReal) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbc)
                .withProcedureName("SP_REGISTRAR_DEVOLUCION")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ID_RESERVA", Types.NUMERIC),
                        new SqlParameter("P_ID_SUCURSAL_DEV_REAL", Types.NUMERIC),
                        new SqlParameter("P_ID_USUARIO", Types.NUMERIC),
                        new SqlParameter("P_METODO_LIQUIDACION", Types.VARCHAR),
                        new SqlParameter("P_DEVOLUCION_REAL", Types.TIMESTAMP)
                );

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("P_ID_RESERVA", idReserva)
                .addValue("P_ID_SUCURSAL_DEV_REAL", idSucursalDevReal)
                .addValue("P_ID_USUARIO", idUsuario)
                .addValue("P_METODO_LIQUIDACION", metodoLiquidacion)
                .addValue("P_DEVOLUCION_REAL", Timestamp.valueOf(devolucionReal));

        call.execute(params);
    }
}