package mx.huaxyacac.bico.auth;

import java.sql.PreparedStatement;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioRepository {

    public record UsuarioRow(Long id, String nombres, String apellidos, String correo,
                             String passwordHash, String estadoCuenta, String rol) {}


    private final JdbcTemplate jdbc;

    public UsuarioRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }


    private static final String BASE = """
            SELECT u.id_usuario, u.nombres, u.apellidos, u.correo, u.password_hash, u.estado_cuenta, r.nombre AS rol
              FROM usuario u
              JOIN rol r ON r.id_rol = u.id_rol
            """;

    public Optional<UsuarioRow> findByCorreo(String correo) {

        return jdbc.query(BASE + " WHERE LOWER(u.correo) = LOWER(?)", (rs, i) -> map(rs), correo)
                .stream().findFirst();
    }

    public Optional<UsuarioRow> findById(Long id) {
        return jdbc.query(BASE + " WHERE u.id_usuario = ?", (rs, i) -> map(rs), id)
                .stream().findFirst();
    }

    public void registrarAcceso(Long id) {
        jdbc.update("UPDATE usuario SET ultimo_acceso = CURRENT_DATE WHERE id_usuario = ?", id);
    }

    private static UsuarioRow map(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new UsuarioRow(rs.getLong("id_usuario"), rs.getString("nombres"), rs.getString("apellidos"), rs.getString("correo"), rs.getString("password_hash"), rs.getString("estado_cuenta"), rs.getString("rol"));
    }

    public Long crear(Long idRol, String nombres, String apellidos,
                      String correo, String telefono, String passwordHash) {
        String sql = """
            INSERT INTO usuario (id_rol, nombres, apellidos, correo, telefono, password_hash)
            VALUES (?, ?, ?, ?, ?, ?)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sql, new String[]{"id_usuario"});
            ps.setLong(1, idRol);
            ps.setString(2, nombres.trim());
            ps.setString(3, apellidos.trim());
            ps.setString(4, correo.trim().toLowerCase());
            ps.setString(5, telefono.trim());
            ps.setString(6, passwordHash);
            return ps;
        }, keyHolder);

        return java.util.Objects.requireNonNull(keyHolder.getKey()).longValue();
    }

    public Long findRolIdByNombre(String nombreRol) {
    return jdbc.queryForObject(
            "SELECT id_rol FROM rol WHERE UPPER(nombre) = UPPER(?)",
            Long.class,
            nombreRol.trim()
    );
}
}
