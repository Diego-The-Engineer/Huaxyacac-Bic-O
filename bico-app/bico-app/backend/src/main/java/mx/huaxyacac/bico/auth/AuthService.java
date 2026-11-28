package mx.huaxyacac.bico.auth;

import java.time.LocalDate;
import java.time.Period;
import mx.huaxyacac.bico.auth.AuthController.UsuarioDto;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.security.Roles;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final ClienteRepository clientes;
    private final PasswordEncoder encoder;

    public AuthService(UsuarioRepository usuarios,
                       ClienteRepository clientes,
                       PasswordEncoder encoder) {
        this.usuarios = usuarios;
        this.clientes = clientes;
        this.encoder = encoder;
    }

    
    @Transactional
    public UsuarioDto registrar(RegistroClienteRequest req) {
            if (req.fechaNacimiento() == null || Period.between(req.fechaNacimiento(), LocalDate.now()).getYears() < 18) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El titular debe ser mayor de 18 años.");
            }

            Long idRolCliente = usuarios.findRolIdByNombre("CLIENTE");
            String hash = encoder.encode(req.password());

            Long idUsuario = usuarios.crear(
            idRolCliente,
            req.nombres(),
            req.apellidos(),
            req.correo(),
            req.telefono(),
            hash
        );

        clientes.registrarCompleto(idUsuario, req);

        return new UsuarioDto(
                idUsuario,
                req.nombres().trim(),
                req.apellidos().trim(),
                req.correo().trim().toLowerCase(),
                Roles.normalizar("CLIENTE")
        );

        
    }

    
}