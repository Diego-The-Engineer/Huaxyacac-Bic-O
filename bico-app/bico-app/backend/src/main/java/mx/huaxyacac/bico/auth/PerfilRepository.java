package mx.huaxyacac.bico.auth;

import java.sql.Date;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import mx.huaxyacac.bico.auth.PerfilDtos.ContactoEmergenciaDto;
import mx.huaxyacac.bico.auth.PerfilDtos.ContactoEmergenciaInput;
import mx.huaxyacac.bico.auth.PerfilDtos.EmpleadoInfoDto;
import mx.huaxyacac.bico.auth.PerfilDtos.IdentificacionDto;
import mx.huaxyacac.bico.auth.PerfilDtos.IdentificacionInput;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class PerfilRepository {

    public record UsuarioBaseRow(
            Long idUsuario,
            String nombres,
            String apellidos,
            String correo,
            String telefono,
            String rol,
            String passwordHash
    ) {}

    public record ClientePerfilRow(
            Long idCliente,
            LocalDate fechaNacimiento,
            Long idPais,
            String paisNombre
    ) {}

    private final JdbcTemplate jdbc;

    public PerfilRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<UsuarioBaseRow> buscarUsuarioPorId(Long idUsuario) {
        String sql = """
                SELECT u.id_usuario,
                       u.nombres,
                       u.apellidos,
                       u.correo,
                       u.telefono,
                       r.nombre AS rol,
                       u.password_hash
                  FROM usuario u
                  JOIN rol r ON r.id_rol = u.id_rol
                 WHERE u.id_usuario = ?
                """;
        return jdbc.query(sql, (rs, i) -> new UsuarioBaseRow(
                rs.getLong("id_usuario"),
                rs.getString("nombres"),
                rs.getString("apellidos"),
                rs.getString("correo"),
                rs.getString("telefono"),
                rs.getString("rol"),
                rs.getString("password_hash")
        ), idUsuario).stream().findFirst();
    }

    public Optional<ClientePerfilRow> buscarClientePorUsuario(Long idUsuario) {
        String sql = """
                SELECT c.id_cliente,
                       c.fecha_nacimiento,
                       c.id_pais,
                       p.nombre AS pais_nombre
                  FROM cliente c
                  JOIN pais p ON p.id_pais = c.id_pais
                 WHERE c.id_usuario = ?
                """;
        return jdbc.query(sql, (rs, i) -> new ClientePerfilRow(
                rs.getLong("id_cliente"),
                rs.getDate("fecha_nacimiento").toLocalDate(),
                rs.getLong("id_pais"),
                rs.getString("pais_nombre")
        ), idUsuario).stream().findFirst();
    }

    public Optional<ContactoEmergenciaDto> buscarContactoEmergencia(Long idCliente) {
        String sql = """
                SELECT id_contacto_emergencia, nombre, apellidos, parentesco, telefono, correo
                  FROM contacto_emergencia
                 WHERE id_cliente = ?
                 ORDER BY id_contacto_emergencia
                """;
        return jdbc.query(sql, (rs, i) -> new ContactoEmergenciaDto(
                rs.getLong("id_contacto_emergencia"),
                rs.getString("nombre"),
                rs.getString("apellidos"),
                rs.getString("parentesco"),
                rs.getString("telefono"),
                rs.getString("correo")
        ), idCliente).stream().findFirst();
    }

    public List<IdentificacionDto> listarIdentificaciones(Long idCliente) {
        String sql = """
                SELECT ic.id_identificacion,
                       ic.id_tipo_identificacion,
                       ti.nombre AS tipo_nombre,
                       ic.numero_identificacion,
                       ic.es_principal
                  FROM identificacion_cliente ic
                  JOIN tipo_identificacion ti ON ti.id_tipo_identificacion = ic.id_tipo_identificacion
                 WHERE ic.id_cliente = ?
                 ORDER BY CASE WHEN ic.es_principal = 'S' THEN 0 ELSE 1 END, ic.id_identificacion
                """;
        return jdbc.query(sql, (rs, i) -> new IdentificacionDto(
                rs.getLong("id_identificacion"),
                rs.getLong("id_tipo_identificacion"),
                rs.getString("tipo_nombre"),
                rs.getString("numero_identificacion"),
                "S".equalsIgnoreCase(rs.getString("es_principal"))
        ), idCliente);
    }

    public Optional<EmpleadoInfoDto> buscarEmpleadoPorUsuario(Long idUsuario) {
        String sql = """
                SELECT e.id_empleado,
                       s.nombre AS sucursal
                  FROM empleado e
                  JOIN sucursal s ON s.id_sucursal = e.id_sucursal
                 WHERE e.id_usuario = ?
                """;
        return jdbc.query(sql, (rs, i) -> new EmpleadoInfoDto(
                rs.getLong("id_empleado"),
                rs.getString("sucursal")
        ), idUsuario).stream().findFirst();
    }

    public void actualizarUsuario(Long idUsuario, String nombres, String apellidos, String telefono) {
        jdbc.update("""
                UPDATE usuario
                   SET nombres = ?,
                       apellidos = ?,
                       telefono = ?
                 WHERE id_usuario = ?
                """, nombres, apellidos, telefono, idUsuario);
    }

    public void actualizarCliente(Long idCliente, LocalDate fechaNacimiento, Long idPais) {
        jdbc.update("""
                UPDATE cliente
                   SET fecha_nacimiento = COALESCE(?, fecha_nacimiento),
                       id_pais = COALESCE(?, id_pais)
                 WHERE id_cliente = ?
                """,
                fechaNacimiento != null ? Date.valueOf(fechaNacimiento) : null,
                idPais,
                idCliente);
    }

    public void guardarContactoEmergencia(Long idCliente, ContactoEmergenciaInput c) {
        String apellidos = c.apellidos() != null && !c.apellidos().isBlank() ? c.apellidos().trim() : null;
        String correo = c.correo() != null && !c.correo().isBlank() ? c.correo().trim() : null;

        int actualizados = jdbc.update("""
                UPDATE contacto_emergencia
                   SET nombre = ?,
                       apellidos = ?,
                       parentesco = ?,
                       telefono = ?,
                       correo = COALESCE(?, correo)
                 WHERE id_cliente = ?
                """,
                c.nombre().trim(),
                apellidos,
                c.parentesco().trim(),
                c.telefono().trim(),
                correo,
                idCliente);

        if (actualizados == 0) {
            jdbc.update("""
                    INSERT INTO contacto_emergencia (id_cliente, nombre, apellidos, parentesco, telefono, correo)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    idCliente,
                    c.nombre().trim(),
                    apellidos,
                    c.parentesco().trim(),
                    c.telefono().trim(),
                    correo);
        }
    }

    public void guardarIdentificacion(Long idCliente, IdentificacionInput idIn) {
        if (idIn.idIdentificacion() != null) {
            jdbc.update("""
                    UPDATE identificacion_cliente
                       SET id_tipo_identificacion = ?,
                           numero_identificacion = ?
                     WHERE id_identificacion = ?
                       AND id_cliente = ?
                    """,
                    idIn.idTipoIdentificacion(),
                    idIn.numero().trim().toUpperCase(),
                    idIn.idIdentificacion(),
                    idCliente);
        } else {
            jdbc.update("""
                    INSERT INTO identificacion_cliente (id_cliente, id_tipo_identificacion, numero_identificacion, es_principal)
                    VALUES (?, ?, ?, 'S')
                    """,
                    idCliente,
                    idIn.idTipoIdentificacion(),
                    idIn.numero().trim().toUpperCase());
        }
    }

    public void actualizarPasswordHash(Long idUsuario, String nuevoHash) {
        jdbc.update("UPDATE usuario SET password_hash = ? WHERE id_usuario = ?", nuevoHash, idUsuario);
    }
}