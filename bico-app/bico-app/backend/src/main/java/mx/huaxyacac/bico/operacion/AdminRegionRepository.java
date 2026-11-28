package mx.huaxyacac.bico.operacion;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
public class AdminRegionRepository {

    public record RegionRow(Long id, String nombre, int totalSucursales) {}

    private final JdbcTemplate jdbc;

    public AdminRegionRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<RegionRow> listar() {
        String sql = """
                SELECT r.id_region,
                       r.nombre,
                       COUNT(s.id_sucursal) AS total_sucursales
                  FROM region r
                  LEFT JOIN sucursal s ON s.id_region = r.id_region
                 GROUP BY r.id_region, r.nombre
                 ORDER BY r.id_region
                """;
        return jdbc.query(sql, (rs, i) -> new RegionRow(
                rs.getLong("id_region"),
                rs.getString("nombre"),
                rs.getInt("total_sucursales")
        ));
    }

    public void crear(String nombreRaw) {
        String nombre = validarNombre(nombreRaw);

        Integer duplicados = jdbc.queryForObject(
                "SELECT COUNT(*) FROM region WHERE UPPER(TRIM(nombre)) = UPPER(?)",
                Integer.class,
                nombre
        );
        if (duplicados != null && duplicados > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe una región con ese nombre.");
        }

        jdbc.update("INSERT INTO region (nombre) VALUES (?)", nombre);
    }

    public void actualizar(Long id, String nombreRaw) {
        String nombre = validarNombre(nombreRaw);

        Integer existe = jdbc.queryForObject(
                "SELECT COUNT(*) FROM region WHERE id_region = ?",
                Integer.class,
                id
        );
        if (existe == null || existe == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Región no encontrada.");
        }

        Integer duplicados = jdbc.queryForObject(
                "SELECT COUNT(*) FROM region WHERE UPPER(TRIM(nombre)) = UPPER(?) AND id_region <> ?",
                Integer.class,
                nombre,
                id
        );
        if (duplicados != null && duplicados > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe otra región con ese nombre.");
        }

        jdbc.update("UPDATE region SET nombre = ? WHERE id_region = ?", nombre, id);
    }

    public void eliminar(Long id) {
        Integer sucursales = jdbc.queryForObject(
                "SELECT COUNT(*) FROM sucursal WHERE id_region = ?",
                Integer.class,
                id
        );
        if (sucursales != null && sucursales > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar la región porque tiene " + sucursales + " sucursal(es) asociada(s)."
            );
        }

        int borradas = jdbc.update("DELETE FROM region WHERE id_region = ?", id);
        if (borradas == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Región no encontrada.");
        }
    }

    private String validarNombre(String nombreRaw) {
        String nombre = nombreRaw == null ? "" : nombreRaw.trim();
        if (nombre.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre de la región es obligatorio.");
        }
        if (nombre.length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre no puede superar los 100 caracteres.");
        }
        return nombre;
    }
}