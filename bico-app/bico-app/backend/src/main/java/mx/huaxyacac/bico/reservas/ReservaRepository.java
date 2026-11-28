package mx.huaxyacac.bico.reservas;

import java.math.BigDecimal;
import java.sql.CallableStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import mx.huaxyacac.bico.reservas.ReservaDtos.BicicletaReservaDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.CancelacionResponse;
import mx.huaxyacac.bico.reservas.ReservaDtos.PagoReservaDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.ReservaResumenDto;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ReservaRepository {

    public record TarifaRow(String tipo, BigDecimal precioHora, BigDecimal precioDia, BigDecimal deposito) {}
    public record TemporadaRow(String nombre, BigDecimal porcentaje) {}
    public record ReservaCreada(Long idReserva, String folio) {}
    public record ReservaPropietarioRow(Long idReserva, String folio, Long idCliente) {}
    public record SaldoReservaRow(BigDecimal total, BigDecimal pagado, BigDecimal saldo) {}

    private final JdbcTemplate jdbc;

    public ReservaRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** fn_calcular_costo(p_id_tipo, p_inicio, p_fin) RETURN NUMBER -> RN-06 + RN-07 (precio de UNA bicicleta). */
    public BigDecimal costo(Long idTipo, LocalDateTime inicio, LocalDateTime fin) {
        return jdbc.queryForObject("SELECT fn_calcular_costo(?, ?, ?) FROM dual", BigDecimal.class,
                idTipo, Timestamp.valueOf(inicio), Timestamp.valueOf(fin));
    }

    /** Tarifa vigente en la fecha de inicio (usa fn_id_tarifa_vigente) + depósito del tipo. */
    public Optional<TarifaRow> tarifaVigente(Long idTipo, LocalDateTime inicio) {
        String sql = """
                SELECT t.nombre, f.precio_hora, f.precio_dia, t.deposito_garantia
                  FROM tipo_bicicleta t
                  JOIN tarifa f ON f.id_tarifa = fn_id_tarifa_vigente(t.id_tipo_bicicleta, ?)
                 WHERE t.id_tipo_bicicleta = ?
                """;
        return jdbc.query(sql, (rs, i) -> new TarifaRow(rs.getString(1), rs.getBigDecimal(2), rs.getBigDecimal(3),
                rs.getBigDecimal(4)), Timestamp.valueOf(inicio), idTipo).stream().findFirst();
    }

    /** Temporada alta aplicable (usa fn_id_temporada). Vacío si la fecha no cae en ninguna. */
    public Optional<TemporadaRow> temporada(LocalDateTime inicio) {
        return jdbc.query("""
                SELECT te.nombre, te.porcentaje_incremento
                  FROM temporada te
                 WHERE te.id_temporada = fn_id_temporada(?)
                """, (rs, i) -> new TemporadaRow(rs.getString(1), rs.getBigDecimal(2)),
                Timestamp.valueOf(inicio)).stream().findFirst();
    }

    
    public ReservaCreada crearReserva(Long idCliente, Long sucRecogida, Long sucDevolucion,
                                      LocalDateTime inicio, LocalDateTime fin, String bicicletasCsv) {
        return jdbc.execute((ConnectionCallback<ReservaCreada>) con -> {
            try (CallableStatement cs = con.prepareCall("{call sp_crear_reserva(?, ?, ?, ?, ?, ?, ?, ?)}")) {
                cs.setLong(1, idCliente);
                cs.setLong(2, sucRecogida);
                cs.setLong(3, sucDevolucion);
                cs.setTimestamp(4, Timestamp.valueOf(inicio));
                cs.setTimestamp(5, Timestamp.valueOf(fin));
                cs.setString(6, bicicletasCsv);
                cs.registerOutParameter(7, Types.VARCHAR);   // p_folio
                cs.registerOutParameter(8, Types.NUMERIC);   // p_id_reserva
                cs.execute();
                return new ReservaCreada(cs.getLong(8), cs.getString(7));
            }
        });
    }

    /** Resuelve id_reserva y dueño a partir del folio para JR-09, JR-10 y JR-11. */
    public Optional<ReservaPropietarioRow> buscarPorFolio(String folio) {
        String sql = """
                SELECT id_reserva, folio, id_cliente
                  FROM reserva
                 WHERE UPPER(folio) = UPPER(?)
                """;
        return jdbc.query(sql, (rs, i) -> new ReservaPropietarioRow(
                rs.getLong("id_reserva"),
                rs.getString("folio"),
                rs.getLong("id_cliente")
        ), folio.trim()).stream().findFirst();
    }

    /** JR-09: sp_registrar_anticipo(p_id_reserva, p_metodo, p_ultimos4, p_referencia, p_id_usuario). */
    public void registrarAnticipo(Long idReserva, String metodo, String ultimos4, String referencia, Long idUsuario) {
        jdbc.execute((ConnectionCallback<Void>) con -> {
            try (CallableStatement cs = con.prepareCall("{call sp_registrar_anticipo(?, ?, ?, ?, ?)}")) {
                cs.setLong(1, idReserva);
                cs.setString(2, metodo);
                if (ultimos4 == null || ultimos4.isBlank()) {
                    cs.setNull(3, Types.VARCHAR);
                } else {
                    cs.setString(3, ultimos4);
                }
                cs.setString(4, referencia);
                cs.setLong(5, idUsuario);
                cs.execute();
                return null;
            }
        });
    }

    /** Consulta el estado financiero actualizado de la reserva tras registrar el anticipo. */
    public SaldoReservaRow obtenerSaldo(Long idReserva) {
        String sql = """
                SELECT NVL(r.total_estimado, 0) AS total,
                       NVL((SELECT SUM(p.monto) FROM pago p WHERE p.id_reserva = r.id_reserva), 0) AS pagado
                  FROM reserva r
                 WHERE r.id_reserva = ?
                """;
        return jdbc.queryForObject(sql, (rs, i) -> {
            BigDecimal total = rs.getBigDecimal("total");
            BigDecimal pagado = rs.getBigDecimal("pagado");
            BigDecimal saldo = total.subtract(pagado).max(BigDecimal.ZERO);
            return new SaldoReservaRow(total, pagado, saldo);
        }, idReserva);
    }

    /** JR-10: Listado de reservas del cliente autenticado usando V_RESUMEN_RESERVAS. */
    public List<ReservaResumenDto> listarPorCliente(Long idCliente) {
        String sql = """
                SELECT v.id_reserva,
                       v.folio,
                       v.estado,
                       v.sucursal_recogida,
                       v.sucursal_devolucion,
                       v.inicio_programado,
                       v.fin_programado,
                       NVL(v.total_estimado, 0) AS total,
                       NVL((SELECT SUM(p.monto) FROM pago p WHERE p.id_reserva = v.id_reserva), 0) AS pagado
                  FROM v_resumen_reservas v
                  JOIN reserva r ON r.id_reserva = v.id_reserva
                 WHERE r.id_cliente = ?
                 ORDER BY v.inicio_programado DESC
                """;
        return jdbc.query(sql, (rs, i) -> mapResumen(rs), idCliente);
    }

    public Optional<ReservaResumenDto> buscarResumenPorId(Long idReserva) {
        String sql = """
                SELECT v.id_reserva,
                       v.folio,
                       v.estado,
                       v.sucursal_recogida,
                       v.sucursal_devolucion,
                       v.inicio_programado,
                       v.fin_programado,
                       NVL(v.total_estimado, 0) AS total,
                       NVL((SELECT SUM(p.monto) FROM pago p WHERE p.id_reserva = v.id_reserva), 0) AS pagado
                  FROM v_resumen_reservas v
                 WHERE v.id_reserva = ?
                """;
        return jdbc.query(sql, (rs, i) -> mapResumen(rs), idReserva).stream().findFirst();
    }

    public List<BicicletaReservaDto> listarBicicletas(Long idReserva) {
        String sql = """
                SELECT b.id_bicicleta,
                       b.codigo_interno,
                       tb.nombre AS tipo,
                       b.marca,
                       b.modelo,
                       b.color,
                       b.talla_cuadro
                  FROM detalle_reserva dr
                  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
                  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
                 WHERE dr.id_reserva = ?
                 ORDER BY b.codigo_interno
                """;
        return jdbc.query(sql, (rs, i) -> new BicicletaReservaDto(
                rs.getLong("id_bicicleta"),
                rs.getString("codigo_interno"),
                rs.getString("tipo"),
                rs.getString("marca"),
                rs.getString("modelo"),
                rs.getString("color"),
                rs.getString("talla_cuadro")
        ), idReserva);
    }

    public List<PagoReservaDto> listarPagos(Long idReserva) {
        String sql = """
                SELECT p.id_pago,
                       cp.nombre AS concepto,
                       p.metodo,
                       p.ultimos4_tarjeta,
                       p.referencia,
                       p.monto,
                       p.fecha_hora
                  FROM pago p
                  JOIN concepto_pago cp ON cp.id_concepto_pago = p.id_concepto_pago
                 WHERE p.id_reserva = ?
                 ORDER BY p.fecha_hora ASC
                """;
        return jdbc.query(sql, (rs, i) -> new PagoReservaDto(
                rs.getLong("id_pago"),
                rs.getString("concepto"),
                rs.getString("metodo"),
                rs.getString("ultimos4_tarjeta"),
                rs.getString("referencia"),
                rs.getBigDecimal("monto"),
                rs.getTimestamp("fecha_hora").toLocalDateTime()
        ), idReserva);
    }

    /** JR-11: sp_cancelar_reserva(p_id_reserva, p_id_usuario, p_monto_reembolso OUT, p_monto_retenido OUT). */
    public CancelacionResponse cancelarReserva(Long idReserva, String folio, Long idUsuario) {
        return jdbc.execute((ConnectionCallback<CancelacionResponse>) con -> {
            try (CallableStatement cs = con.prepareCall("{call sp_cancelar_reserva(?, ?, ?, ?)}")) {
                cs.setLong(1, idReserva);
                cs.setLong(2, idUsuario);
                cs.registerOutParameter(3, Types.NUMERIC); // p_monto_reembolso
                cs.registerOutParameter(4, Types.NUMERIC); // p_monto_retenido
                cs.execute();
                BigDecimal reembolso = cs.getBigDecimal(3) != null ? cs.getBigDecimal(3) : BigDecimal.ZERO;
                BigDecimal retenido = cs.getBigDecimal(4) != null ? cs.getBigDecimal(4) : BigDecimal.ZERO;
                return new CancelacionResponse(folio, reembolso, retenido);
            }
        });
    }

    private static ReservaResumenDto mapResumen(ResultSet rs) throws SQLException {
        BigDecimal total = rs.getBigDecimal("total");
        BigDecimal pagado = rs.getBigDecimal("pagado");
        return new ReservaResumenDto(
                rs.getLong("id_reserva"),
                rs.getString("folio"),
                rs.getString("estado"),
                rs.getString("sucursal_recogida"),
                rs.getString("sucursal_devolucion"),
                rs.getTimestamp("inicio_programado").toLocalDateTime(),
                rs.getTimestamp("fin_programado").toLocalDateTime(),
                total,
                pagado,
                total.subtract(pagado).max(BigDecimal.ZERO)
        );
    }
}   