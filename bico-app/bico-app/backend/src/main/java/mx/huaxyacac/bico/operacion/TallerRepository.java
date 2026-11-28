package mx.huaxyacac.bico.operacion;

import java.math.BigDecimal;
import java.sql.Types;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import mx.huaxyacac.bico.operacion.TallerDtos.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.SqlOutParameter;
import org.springframework.jdbc.core.SqlParameter;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.simple.SimpleJdbcCall;
import org.springframework.stereotype.Repository;

@Repository
public class TallerRepository {

    public record UltimaRevisionRow(Long idRevision, String resumen) {}

    private final JdbcTemplate jdbc;

    public TallerRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BicicletaTallerDto> listarBicicletasEnTaller() {
        String sql = """
                SELECT b.id_bicicleta,
                       b.codigo_interno,
                       b.numero_serie,
                       tb.nombre AS tipo_bicicleta,
                       b.marca,
                       b.modelo,
                       b.color,
                       s.nombre AS sucursal_actual,
                       eb.nombre AS estado
                  FROM bicicleta b
                  JOIN tipo_bicicleta tb ON tb.id_tipo_bicicleta = b.id_tipo_bicicleta
                  JOIN sucursal s ON s.id_sucursal = b.id_sucursal_actual
                  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
                 WHERE UPPER(eb.nombre) IN ('EN_REVISION', 'EN_MANTENIMIENTO', 'EN REVISION', 'EN MANTENIMIENTO')
                    OR EXISTS (
                        SELECT 1 FROM orden_mantenimiento om
                         WHERE om.id_bicicleta = b.id_bicicleta
                           AND om.fecha_fin IS NULL
                    )
                 ORDER BY b.codigo_interno
                """;

        return jdbc.query(sql, (rs, i) -> {
            Long idBicicleta = rs.getLong("id_bicicleta");
            UltimaRevisionRow rev = buscarUltimaRevisionConFallas(idBicicleta).orElse(null);
            OrdenAbiertaDto orden = buscarOrdenAbierta(idBicicleta).orElse(null);

            return new BicicletaTallerDto(
                    idBicicleta,
                    rs.getString("codigo_interno"),
                    rs.getString("numero_serie"),
                    rs.getString("tipo_bicicleta"),
                    rs.getString("marca"),
                    rs.getString("modelo"),
                    rs.getString("color"),
                    rs.getString("sucursal_actual"),
                    rs.getString("estado"),
                    rev != null ? rev.idRevision() : null,
                    rev != null ? rev.resumen() : null,
                    orden
            );
        });
    }

    private Optional<UltimaRevisionRow> buscarUltimaRevisionConFallas(Long idBicicleta) {
        String sql = """
                SELECT r.id_revision,
                       r.tipo_revision || ' (' || r.resultado_general || ')' ||
                       NVL(' · ' || r.observaciones, '') ||
                       NVL(' | Fallas: ' || (
                           SELECT LISTAGG(pi.nombre || NVL(' (' || d.comentario || ')', ''), ', ')
                                  WITHIN GROUP (ORDER BY d.id_detalle_revision)
                             FROM detalle_revision d
                             JOIN punto_inspeccion pi ON pi.id_punto_inspeccion = d.id_punto_inspeccion
                            WHERE d.id_revision = r.id_revision
                              AND d.resultado IN ('FALLA', 'REQUIERE_AJUSTE')
                       ), '') AS resumen
                  FROM revision r
                 WHERE r.id_bicicleta = ?
                 ORDER BY r.fecha_hora DESC, r.id_revision DESC
                 FETCH FIRST 1 ROWS ONLY
                """;
        return jdbc.query(sql, (rs, i) -> new UltimaRevisionRow(
                rs.getLong("id_revision"),
                rs.getString("resumen")
        ), idBicicleta).stream().findFirst();
    }

    private Optional<OrdenAbiertaDto> buscarOrdenAbierta(Long idBicicleta) {
        String sql = """
                SELECT om.id_orden_mantenimiento,
                       om.id_revision,
                       u.nombres || ' ' || u.apellidos AS responsable,
                       om.descripcion_trabajo,
                       om.costo_mano_obra,
                       om.fecha_inicio
                  FROM orden_mantenimiento om
                  JOIN usuario u ON u.id_usuario = om.id_usuario_responsable
                 WHERE om.id_bicicleta = ?
                   AND om.fecha_fin IS NULL
                 ORDER BY om.id_orden_mantenimiento DESC
                 FETCH FIRST 1 ROWS ONLY
                """;

        return jdbc.query(sql, (rs, i) -> {
            Long idOrden = rs.getLong("id_orden_mantenimiento");
            BigDecimal manoObra = rs.getBigDecimal("costo_mano_obra");
            List<RefaccionDto> refacciones = listarRefacciones(idOrden);
            BigDecimal totalRef = refacciones.stream()
                    .map(RefaccionDto::subtotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            return new OrdenAbiertaDto(
                    idOrden,
                    (Long) rs.getObject("id_revision", Long.class),
                    rs.getString("responsable"),
                    rs.getString("descripcion_trabajo"),
                    manoObra,
                    rs.getTimestamp("fecha_inicio").toLocalDateTime(),
                    totalRef,
                    manoObra.add(totalRef),
                    refacciones
            );
        }, idBicicleta).stream().findFirst();
    }

    private List<RefaccionDto> listarRefacciones(Long idOrdenMantenimiento) {
        String sql = """
                SELECT id_refaccion,
                       descripcion,
                       cantidad,
                       costo_unitario,
                       (cantidad * costo_unitario) AS subtotal
                  FROM refaccion_mantenimiento
                 WHERE id_orden_mantenimiento = ?
                 ORDER BY id_refaccion
                """;
        return jdbc.query(sql, (rs, i) -> new RefaccionDto(
                rs.getLong("id_refaccion"),
                rs.getString("descripcion"),
                rs.getInt("cantidad"),
                rs.getBigDecimal("costo_unitario"),
                rs.getBigDecimal("subtotal")
        ), idOrdenMantenimiento);
    }

    public Long llamarSpAbrirOrden(Long idBicicleta, Long idRevision, Long idUsuario,
                                   String descripcion, BigDecimal costoManoObra) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbc)
                .withProcedureName("SP_ABRIR_ORDEN_MANTENIMIENTO")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ID_BICICLETA", Types.NUMERIC),
                        new SqlParameter("P_ID_REVISION", Types.NUMERIC),
                        new SqlParameter("P_ID_USUARIO", Types.NUMERIC),
                        new SqlParameter("P_DESCRIPCION", Types.VARCHAR),
                        new SqlParameter("P_COSTO_MANO_OBRA", Types.NUMERIC),
                        new SqlOutParameter("P_ID_ORDEN", Types.NUMERIC)
                );

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("P_ID_BICICLETA", idBicicleta)
                .addValue("P_ID_REVISION", idRevision, Types.NUMERIC)
                .addValue("P_ID_USUARIO", idUsuario)
                .addValue("P_DESCRIPCION", descripcion.trim())
                .addValue("P_COSTO_MANO_OBRA", costoManoObra);

        Map<String, Object> out = call.execute(params);
        Number idGenerado = (Number) out.get("P_ID_ORDEN");
        return idGenerado != null ? idGenerado.longValue() : null;
    }

    public void insertarRefaccion(Long idOrden, String descripcion, Integer cantidad, BigDecimal costoUnitario) {
        jdbc.update("""
                INSERT INTO refaccion_mantenimiento (id_orden_mantenimiento, descripcion, cantidad, costo_unitario)
                VALUES (?, ?, ?, ?)
                """, idOrden, descripcion.trim(), cantidad, costoUnitario);
    }

    public void llamarSpCerrarMantenimiento(Long idOrden, String resultado, Long idUsuario, BigDecimal costoManoObra) {
        SimpleJdbcCall call = new SimpleJdbcCall(jdbc)
                .withProcedureName("SP_CERRAR_MANTENIMIENTO")
                .withoutProcedureColumnMetaDataAccess()
                .declareParameters(
                        new SqlParameter("P_ID_ORDEN", Types.NUMERIC),
                        new SqlParameter("P_RESULTADO", Types.VARCHAR),
                        new SqlParameter("P_ID_USUARIO", Types.NUMERIC),
                        new SqlParameter("P_COSTO_MANO_OBRA", Types.NUMERIC)
                );

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("P_ID_ORDEN", idOrden)
                .addValue("P_RESULTADO", resultado)
                .addValue("P_ID_USUARIO", idUsuario)
                .addValue("P_COSTO_MANO_OBRA", costoManoObra);

        call.execute(params);
    }
}