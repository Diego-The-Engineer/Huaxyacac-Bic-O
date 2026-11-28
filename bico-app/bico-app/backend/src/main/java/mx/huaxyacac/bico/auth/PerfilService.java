package mx.huaxyacac.bico.auth;

import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import mx.huaxyacac.bico.auth.PerfilDtos.ActualizarPerfilRequest;
import mx.huaxyacac.bico.auth.PerfilDtos.CambiarPasswordRequest;
import mx.huaxyacac.bico.auth.PerfilDtos.PerfilResponse;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.db.DbContext;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PerfilService {

    private final PerfilRepository repo;
    private final PasswordEncoder passwordEncoder;
    private final DbContext dbContext;

    public PerfilService(PerfilRepository repo, PasswordEncoder passwordEncoder, DbContext dbContext) {
        this.repo = repo;
        this.passwordEncoder = passwordEncoder;
        this.dbContext = dbContext;
    }

    @Transactional(readOnly = true)
    public PerfilResponse obtenerPerfil(UserPrincipal principal) {
        var u = repo.buscarUsuarioPorId(principal.idUsuario())
                .orElseThrow(() -> ApiException.noEncontrado("Usuario no encontrado."));

        String rol = normalizarRol(u.rol());

        if ("CLIENTE".equals(rol)) {
            var cli = repo.buscarClientePorUsuario(u.idUsuario())
                    .orElseThrow(() -> ApiException.noEncontrado("Perfil de cliente no encontrado."));
            var contacto = repo.buscarContactoEmergencia(cli.idCliente()).orElse(null);
            var ids = repo.listarIdentificaciones(cli.idCliente());

            return new PerfilResponse(
                    u.idUsuario(), u.nombres(), u.apellidos(), u.correo(), u.telefono(), rol,
                    cli.fechaNacimiento(), cli.idPais(), cli.paisNombre(),
                    contacto, ids, null
            );
        }

        var emp = "EMPLEADO".equals(rol)
                ? repo.buscarEmpleadoPorUsuario(u.idUsuario()).orElse(null)
                : null;

        return new PerfilResponse(
                u.idUsuario(), u.nombres(), u.apellidos(), u.correo(), u.telefono(), rol,
                null, null, null, null, List.of(), emp
        );
    }

    @Transactional
    public PerfilResponse actualizarPerfil(UserPrincipal principal, ActualizarPerfilRequest req) {
        var u = repo.buscarUsuarioPorId(principal.idUsuario())
                .orElseThrow(() -> ApiException.noEncontrado("Usuario no encontrado."));

        dbContext.fijarUsuario(principal.idUsuario());
        repo.actualizarUsuario(
                u.idUsuario(),
                req.nombres().trim(),
                req.apellidos().trim(),
                req.telefono().trim()
        );

        String rol = normalizarRol(u.rol());
        if ("CLIENTE".equals(rol)) {
            var cli = repo.buscarClientePorUsuario(u.idUsuario())
                    .orElseThrow(() -> ApiException.noEncontrado("Perfil de cliente no encontrado."));

            if (req.fechaNacimiento() != null) {
                int edad = Period.between(req.fechaNacimiento(), LocalDate.now()).getYears();
                if (edad < 18) {
                    throw ApiException.reglaNegocio("El titular de la cuenta debe ser mayor de 18 años.");
                }
            }

            repo.actualizarCliente(cli.idCliente(), req.fechaNacimiento(), req.idPais());

            if (req.contactoEmergencia() != null) {
                repo.guardarContactoEmergencia(cli.idCliente(), req.contactoEmergencia());
            }

            if (req.identificacion() != null
                    && req.identificacion().idTipoIdentificacion() != null
                    && req.identificacion().numero() != null
                    && !req.identificacion().numero().isBlank()) {
                repo.guardarIdentificacion(cli.idCliente(), req.identificacion());
            }
        }

        return obtenerPerfil(principal);
    }

    @Transactional
    public void cambiarPassword(UserPrincipal principal, CambiarPasswordRequest req) {
        var u = repo.buscarUsuarioPorId(principal.idUsuario())
                .orElseThrow(() -> ApiException.noEncontrado("Usuario no encontrado."));

        if (!passwordEncoder.matches(req.passwordActual(), u.passwordHash())) {
            throw ApiException.reglaNegocio("La contraseña actual no es correcta.");
        }
        if (passwordEncoder.matches(req.passwordNueva(), u.passwordHash())) {
            throw ApiException.reglaNegocio("La nueva contraseña debe ser distinta a la actual.");
        }

        dbContext.fijarUsuario(principal.idUsuario());
        repo.actualizarPasswordHash(u.idUsuario(), passwordEncoder.encode(req.passwordNueva()));
    }

    private static String normalizarRol(String rol) {
        return rol != null ? rol.trim().toUpperCase() : "";
    }
}   