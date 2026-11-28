package mx.huaxyacac.bico.catalogo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class CatalogoRepository {

    public record TipoDto(Long id, String nombre, String descripcion, BigDecimal depositoGarantia,
                          Integer edadRecomendada, Integer estaturaRecomendadaCm, boolean esElectrica,
                          BigDecimal precioHora, BigDecimal precioDia, String fotografia) {}

    public record HorarioDto(int dia, String apertura, String cierre) {}

    public record SucursalDto(Long id, String nombre, String direccion, String colonia, String telefono,
                              BigDecimal latitud, BigDecimal longitud, String region, List<HorarioDto> horarios) {}

    public record TemporadaDto(Long id, String nombre, LocalDate fechaInicio, LocalDate fechaFin,
                               BigDecimal porcentajeIncremento) {}

    private final JdbcTemplate jdbc;

    public CatalogoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }


    public List<TipoDto> tipos() {
        String sql = """
                SELECT t.id_tipo_bicicleta, t.nombre, t.descripcion, t.deposito_garantia, t.edad_recomendada,
                       t.estatura_recomendada_cm, t.es_electrica, f.precio_hora, f.precio_dia,
                       (SELECT b.fotografia
                          FROM bicicleta b
                         WHERE b.id_tipo_bicicleta = t.id_tipo_bicicleta
                           AND b.fotografia IS NOT NULL
                           AND ROWNUM = 1) AS fotografia
                  FROM tipo_bicicleta t
                  LEFT JOIN tarifa f ON f.id_tipo_bicicleta = t.id_tipo_bicicleta AND f.vigente_hasta IS NULL
                 ORDER BY t.id_tipo_bicicleta
                """;
        return jdbc.query(sql, (rs, i) -> new TipoDto(
                rs.getLong("id_tipo_bicicleta"),
                rs.getString("nombre"),
                rs.getString("descripcion"),
                rs.getBigDecimal("deposito_garantia"),
                rs.getObject("edad_recomendada", Integer.class),
                rs.getObject("estatura_recomendada_cm", Integer.class),
                "S".equals(rs.getString("es_electrica")),
                rs.getBigDecimal("precio_hora"),
                rs.getBigDecimal("precio_dia"),
                rs.getString("fotografia")));
    }

    /** Sucursales activas con su horario por día. Dos consultas y se arma en memoria (evita duplicar filas). */
    public List<SucursalDto> sucursales() {
        Map<Long, List<HorarioDto>> horarios = new LinkedHashMap<>();
        jdbc.query("SELECT id_sucursal, dia_semana, hora_apertura, hora_cierre FROM horario ORDER BY id_sucursal, dia_semana",
                rs -> {
                    horarios.computeIfAbsent(rs.getLong("id_sucursal"), k -> new ArrayList<>())
                            .add(new HorarioDto(rs.getInt("dia_semana"), rs.getString("hora_apertura"), rs.getString("hora_cierre")));
                });
        String sql = """
                SELECT s.id_sucursal, s.nombre, s.direccion, s.colonia, s.telefono, s.latitud, s.longitud, r.nombre AS region
                  FROM sucursal s
                  JOIN region r ON r.id_region = s.id_region
                 WHERE s.estado = 'ACTIVA'
                 ORDER BY s.id_sucursal
                """;
        return jdbc.query(sql, (rs, i) -> new SucursalDto(
                rs.getLong("id_sucursal"), rs.getString("nombre"), rs.getString("direccion"), rs.getString("colonia"),
                rs.getString("telefono"), rs.getBigDecimal("latitud"), rs.getBigDecimal("longitud"), rs.getString("region"),
                horarios.getOrDefault(rs.getLong("id_sucursal"), List.of())));
    }

    /** Temporadas que aún no terminan (para la página de políticas y para avisar de incrementos). */
    public List<TemporadaDto> temporadasVigentesOProximas() {
        return jdbc.query("""
                SELECT id_temporada, nombre, fecha_inicio, fecha_fin, porcentaje_incremento
                  FROM temporada
                 WHERE fecha_fin >= TRUNC(CURRENT_DATE)
                 ORDER BY fecha_inicio
                """, (rs, i) -> new TemporadaDto(
                rs.getLong("id_temporada"), rs.getString("nombre"),
                rs.getTimestamp("fecha_inicio").toLocalDateTime().toLocalDate(),
                rs.getTimestamp("fecha_fin").toLocalDateTime().toLocalDate(),
                rs.getBigDecimal("porcentaje_incremento")));
    }

    public record PaisRow(Long id, String nombre, String codigoIso) {}
    public record TipoIdentificacionRow(Long id, String nombre) {}

    public List<PaisRow> listarPaises() {
        String sql = """
                SELECT id_pais, nombre, codigo_iso
                  FROM pais
                 ORDER BY CASE WHEN codigo_iso = 'MX' THEN 0 ELSE 1 END, nombre
                """;
        return jdbc.query(sql, (rs, i) -> new PaisRow(
                rs.getLong("id_pais"),
                rs.getString("nombre"),
                rs.getString("codigo_iso")
        ));
    }

    public List<TipoIdentificacionRow> listarTiposIdentificacion() {
        String sql = "SELECT id_tipo_identificacion, nombre FROM tipo_identificacion ORDER BY id_tipo_identificacion";
        return jdbc.query(sql, (rs, i) -> new TipoIdentificacionRow(
                rs.getLong("id_tipo_identificacion"),
                rs.getString("nombre")
        ));
    }
}