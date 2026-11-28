package mx.huaxyacac.bico.operacion;

import java.sql.Date;
import java.util.List;
import mx.huaxyacac.bico.operacion.ReportesDtos.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class ReportesRepository {

    private final JdbcTemplate jdbc;

    public ReportesRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<IngresoRollupRow> consultarIngresosRollup(String desdeIso, String hastaIso) {
        String sql = """
                SELECT NVL(TO_CHAR(r.inicio_programado, 'YYYY-MM'), 'TOTAL GENERAL') AS mes,
                       CASE
                         WHEN GROUPING(TO_CHAR(r.inicio_programado, 'YYYY-MM')) = 1 THEN '—'
                         WHEN GROUPING(s.nombre) = 1 THEN 'Subtotal mes'
                         ELSE s.nombre
                       END AS sucursal,
                       CASE
                         WHEN GROUPING(s.nombre) = 1 THEN '—'
                         WHEN GROUPING(tb.nombre) = 1 THEN 'Subtotal sucursal'
                         ELSE tb.nombre
                       END AS tipo_bicicleta,
                       GROUPING_ID(TO_CHAR(r.inicio_programado, 'YYYY-MM'), s.nombre, tb.nombre) AS nivel_rollup,
                       COUNT(DISTINCT r.id_reserva) AS total_reservas,
                       COUNT(dr.id_detalle_reserva) AS unidades_rentadas,
                       NVL(SUM(dr.subtotal), 0) AS ingreso_renta
                  FROM reserva r
                  JOIN detalle_reserva dr ON dr.id_reserva = r.id_reserva
                  JOIN sucursal s ON s.id_sucursal = r.id_sucursal_recogida
                  JOIN bicicleta b ON b.id_bicicleta = dr.id_bicicleta
                  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
                 WHERE r.estado NOT IN ('CANCELADA', 'NO_PRESENTADA')
                   AND (? IS NULL OR TRUNC(r.inicio_programado) >= TO_DATE(?, 'YYYY-MM-DD'))
                   AND (? IS NULL OR TRUNC(r.inicio_programado) <= TO_DATE(?, 'YYYY-MM-DD'))
                 GROUP BY ROLLUP(TO_CHAR(r.inicio_programado, 'YYYY-MM'), s.nombre, tb.nombre)
                 ORDER BY TO_CHAR(r.inicio_programado, 'YYYY-MM') NULLS LAST,
                          s.nombre NULLS LAST,
                          tb.nombre NULLS LAST
                """;

        return jdbc.query(
                sql,
                ps -> {
                    ps.setString(1, desdeIso);
                    ps.setString(2, desdeIso);
                    ps.setString(3, hastaIso);
                    ps.setString(4, hastaIso);
                },
                (rs, i) -> new IngresoRollupRow(
                        rs.getString("mes"),
                        rs.getString("sucursal"),
                        rs.getString("tipo_bicicleta"),
                        rs.getInt("nivel_rollup"),
                        rs.getLong("total_reservas"),
                        rs.getLong("unidades_rentadas"),
                        rs.getBigDecimal("ingreso_renta")
                )
        );
    }

    public List<RankingBicicletaDto> consultarRankingBicicletas() {
        String sql = """
                SELECT b.id_bicicleta,
                       b.codigo_interno,
                       tb.nombre AS tipo_bicicleta,
                       b.marca,
                       b.modelo,
                       s.nombre AS sucursal_actual,
                       eb.nombre AS estado,
                       COUNT(dr.id_detalle_reserva) AS veces_rentada,
                       NVL(ROUND(SUM((r.fin_programado - r.inicio_programado) * 24), 1), 0) AS horas_rentadas,
                       NVL(SUM(dr.subtotal), 0) AS ingreso_generado
                  FROM bicicleta b
                  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
                  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
                  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
                  LEFT JOIN detalle_reserva dr ON dr.id_bicicleta = b.id_bicicleta
                  LEFT JOIN reserva r ON r.id_reserva = dr.id_reserva
                                     AND r.estado NOT IN ('CANCELADA', 'NO_PRESENTADA')
                 GROUP BY b.id_bicicleta, b.codigo_interno, tb.nombre, b.marca, b.modelo, s.nombre, eb.nombre
                 ORDER BY veces_rentada DESC, ingreso_generado DESC, b.codigo_interno ASC
                """;

        return jdbc.query(sql, (rs, i) -> new RankingBicicletaDto(
                rs.getLong("id_bicicleta"),
                rs.getString("codigo_interno"),
                rs.getString("tipo_bicicleta"),
                rs.getString("marca"),
                rs.getString("modelo"),
                rs.getString("sucursal_actual"),
                rs.getString("estado"),
                rs.getLong("veces_rentada"),
                rs.getBigDecimal("horas_rentadas"),
                rs.getBigDecimal("ingreso_generado")
        ));
    }

    /** Consulta #7 (RF-09): Ocupación y disponibilidad actual por sucursal. */
    public List<OcupacionSucursalDto> consultarOcupacionSucursales() {
        String sql = """
                SELECT id_sucursal,
                       sucursal_actual AS sucursal,
                       COUNT(*) AS total_bicicletas,
                       SUM(CASE WHEN UPPER(estado) = 'DISPONIBLE' THEN 1 ELSE 0 END) AS disponibles,
                       SUM(CASE WHEN UPPER(estado) = 'EN_RENTA' THEN 1 ELSE 0 END) AS en_renta,
                       SUM(CASE WHEN UPPER(estado) IN ('EN_REVISION', 'EN_MANTENIMIENTO') THEN 1 ELSE 0 END) AS en_taller,
                       SUM(CASE WHEN UPPER(estado) IN ('FUERA_SERVICIO', 'BAJA') THEN 1 ELSE 0 END) AS fuera_servicio,
                       ROUND(
                         CASE WHEN COUNT(*) = 0 THEN 0
                              ELSE (SUM(CASE WHEN UPPER(estado) = 'EN_RENTA' THEN 1 ELSE 0 END) * 100.0) / COUNT(*)
                         END, 1
                       ) AS porcentaje_ocupacion
                  FROM v_inventario_actual
                 GROUP BY id_sucursal, sucursal_actual
                 ORDER BY id_sucursal
                """;

        return jdbc.query(sql, (rs, i) -> new OcupacionSucursalDto(
                rs.getLong("id_sucursal"),
                rs.getString("sucursal"),
                rs.getLong("total_bicicletas"),
                rs.getLong("disponibles"),
                rs.getLong("en_renta"),
                rs.getLong("en_taller"),
                rs.getLong("fuera_servicio"),
                rs.getBigDecimal("porcentaje_ocupacion")
        ));
    }

    public List<ResumenEstadoReservaDto> consultarResumenEstados() {
        String sql = """
                SELECT estado,
                       COUNT(*) AS total_reservas,
                       NVL(SUM(num_bicicletas), 0) AS total_bicicletas,
                       NVL(SUM(total_estimado), 0) AS total_estimado,
                       NVL(SUM(total_cargos), 0) AS total_cargos,
                       NVL(SUM(ingreso_neto), 0) AS ingreso_neto
                  FROM v_resumen_reservas
                 GROUP BY estado
                 ORDER BY total_reservas DESC
                """;

        return jdbc.query(sql, (rs, i) -> new ResumenEstadoReservaDto(
                rs.getString("estado"),
                rs.getLong("total_reservas"),
                rs.getLong("total_bicicletas"),
                rs.getBigDecimal("total_estimado"),
                rs.getBigDecimal("total_cargos"),
                rs.getBigDecimal("ingreso_neto")
        ));
    }


    public List<AlertaRevisionDto> consultarAlertasRevision() {
        String sql = """
                SELECT id_bicicleta,
                       codigo_interno,
                       tipo_bicicleta,
                       sucursal_actual,
                       estado,
                       ultima_revision_periodica,
                       dias_sin_revision
                  FROM v_alerta_revision_periodica
                 ORDER BY dias_sin_revision DESC NULLS FIRST, codigo_interno ASC
                """;

        return jdbc.query(sql, (rs, i) -> {
            Date ult = rs.getDate("ultima_revision_periodica");
            return new AlertaRevisionDto(
                    rs.getLong("id_bicicleta"),
                    rs.getString("codigo_interno"),
                    rs.getString("tipo_bicicleta"),
                    rs.getString("sucursal_actual"),
                    rs.getString("estado"),
                    ult != null ? ult.toLocalDate() : null,
                    (Integer) rs.getObject("dias_sin_revision", Integer.class)
            );
        });
    }
}