package mx.huaxyacac.bico.reservas;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class DisponibilidadRepository {

    public record BicicletaDisponibleDto(
            Long id,
            String codigo,
            String marca,
            String modelo,
            String rodada,
            String talla,
            String color,
            String foto
    ) {}

    private final JdbcTemplate jdbc;

    public DisponibilidadRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<BicicletaDisponibleDto> buscarDisponibles(Long idTipo,
                                                          Long idSucursal,
                                                          LocalDateTime inicio,
                                                          LocalDateTime fin) {
        String sql = """
                SELECT b.id_bicicleta,
                       b.codigo_interno,
                       b.marca,
                       b.modelo,
                       b.rodada,
                       b.talla_cuadro,
                       b.color,
                       b.fotografia
                  FROM bicicleta b
                  JOIN estado_bicicleta eb ON eb.id_estado_bicicleta = b.id_estado_bicicleta
                 WHERE b.id_tipo_bicicleta = ?
                   AND b.id_sucursal_actual = ?
                   AND eb.permite_renta = 'S'
                   AND NOT EXISTS (
                       SELECT 1
                         FROM detalle_reserva dr
                         JOIN reserva r ON r.id_reserva = dr.id_reserva
                        WHERE dr.id_bicicleta = b.id_bicicleta
                          AND r.estado IN ('PENDIENTE_PAGO', 'CONFIRMADA', 'EN_CURSO')
                          AND r.inicio_programado < ?
                          AND r.fin_programado > ?
                   )
                 ORDER BY b.codigo_interno
                """;

        return jdbc.query(
                sql,
                (rs, rowNum) -> new BicicletaDisponibleDto(
                        rs.getLong("id_bicicleta"),
                        rs.getString("codigo_interno"),
                        rs.getString("marca"),
                        rs.getString("modelo"),
                        rs.getString("rodada"),
                        rs.getString("talla_cuadro"),
                        rs.getString("color"),
                        rs.getString("fotografia")
                ),
                idTipo,
                idSucursal,
                Timestamp.valueOf(fin),
                Timestamp.valueOf(inicio)
        );
    }
}