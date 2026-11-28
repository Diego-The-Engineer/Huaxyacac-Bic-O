package mx.huaxyacac.bico.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import mx.huaxyacac.bico.auth.UsuarioRepository.UsuarioRow;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.security.JwtService;
import mx.huaxyacac.bico.security.Roles;
import mx.huaxyacac.bico.security.UserPrincipal;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(@NotBlank @Email String correo, @NotBlank String password) {}
    public record UsuarioDto(Long id, String nombres, String apellidos, String correo, String rol) {}
    public record LoginResponse(String token, UsuarioDto usuario) {}

    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final AuthService authService;

    public AuthController(UsuarioRepository usuarios, PasswordEncoder encoder, JwtService jwt, AuthService authService) {
        this.usuarios = usuarios;
        this.encoder = encoder;
        this.jwt = jwt;
        this.authService = authService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        UsuarioRow u = usuarios.findByCorreo(req.correo().trim())
                .orElseThrow(() -> ApiException.noAutenticado("Correo o contraseña incorrectos."));
        if (!encoder.matches(req.password(), u.passwordHash())) {
            throw ApiException.noAutenticado("Correo o contraseña incorrectos.");
        }
        if (!"ACTIVA".equals(u.estadoCuenta())) {
            throw ApiException.prohibido("Tu cuenta está bloqueada. Comunícate con la sucursal.");
        }
        usuarios.registrarAcceso(u.id());
        UsuarioDto dto = aDto(u);
        String token = jwt.generar(new UserPrincipal(u.id(), u.correo(), dto.rol()));
        return new LoginResponse(token, dto);
    }

    @GetMapping("/me")
    public UsuarioDto me(@AuthenticationPrincipal UserPrincipal p) {
        return usuarios.findById(p.idUsuario()).map(AuthController::aDto)
                .orElseThrow(() -> ApiException.noAutenticado("La sesión ya no es válida."));
    }

    @PostMapping("/registro")
    public ResponseEntity<UsuarioDto> registro(@Valid @RequestBody RegistroClienteRequest req) {
        UsuarioDto creado = authService.registrar(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    static UsuarioDto aDto(UsuarioRow u) {
        return new UsuarioDto(u.id(), u.nombres(), u.apellidos(), u.correo(), Roles.normalizar(u.rol()));
    }
}