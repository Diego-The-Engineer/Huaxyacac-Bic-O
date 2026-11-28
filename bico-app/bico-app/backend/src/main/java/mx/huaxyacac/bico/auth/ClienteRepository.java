package mx.huaxyacac.bico.auth;
import java.util.Optional;
import java.sql.Date;
import java.sql.PreparedStatement;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;


@Repository
public class ClienteRepository {

    private final JdbcTemplate jdbc;

    public ClienteRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Long registrarCompleto(Long idUsuario, RegistroClienteRequest req) {
        String sqlCliente = """
            INSERT INTO cliente (id_usuario, fecha_nacimiento, id_pais)
            VALUES (?, ?, ?)
            """;

        KeyHolder keyHolder = new GeneratedKeyHolder();

        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(sqlCliente, new String[]{"id_cliente"});
            ps.setLong(1, idUsuario);
            ps.setDate(2, Date.valueOf(req.fechaNacimiento()));
            ps.setLong(3, req.idPais());
            return ps;
        }, keyHolder);

        Long idCliente = java.util.Objects.requireNonNull(keyHolder.getKey()).longValue();

        String sqlContacto = """
            INSERT INTO contacto_emergencia (id_cliente, nombre, apellidos, parentesco, telefono)
            VALUES (?, ?, ?, ?, ?)
            """;

        jdbc.update(
                sqlContacto,
                idCliente,
                req.contactoNombre().trim(),
                req.contactoApellidos() != null ? req.contactoApellidos().trim() : null,
                req.contactoParentesco().trim(),
                req.contactoTelefono().trim()
        );

        String sqlIdentificacion = """
            INSERT INTO identificacion_cliente (id_cliente, id_tipo_identificacion, numero_identificacion, es_principal)
            VALUES (?, ?, ?, 'S')
            """;

        jdbc.update(
                sqlIdentificacion,
                idCliente,
                req.idTipoIdentificacion(),
                req.numeroIdentificacion().trim().toUpperCase()
        );

        return idCliente;
    }

    public Optional<Long> idPorUsuario(Long idUsuario) {
    String sql = "SELECT id_cliente FROM cliente WHERE id_usuario = ?";
    return jdbc.query(sql, (rs, rowNum) -> rs.getLong("id_cliente"), idUsuario).stream().findFirst();
    }

}