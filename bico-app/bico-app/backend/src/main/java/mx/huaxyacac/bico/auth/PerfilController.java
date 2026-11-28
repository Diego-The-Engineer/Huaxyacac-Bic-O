package mx.huaxyacac.bico.auth;

import jakarta.validation.Valid;
import java.util.Map;
import mx.huaxyacac.bico.auth.PerfilDtos.ActualizarPerfilRequest;
import mx.huaxyacac.bico.auth.PerfilDtos.CambiarPasswordRequest;
import mx.huaxyacac.bico.auth.PerfilDtos.PerfilResponse;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    private final PerfilService service;

    public PerfilController(PerfilService service) {
        this.service = service;
    }

    @GetMapping
    public PerfilResponse obtener(@AuthenticationPrincipal UserPrincipal usuario) {
        return service.obtenerPerfil(usuario);
    }

    @PutMapping
    public PerfilResponse actualizar(@AuthenticationPrincipal UserPrincipal usuario,
                                     @Valid @RequestBody ActualizarPerfilRequest req) {
        return service.actualizarPerfil(usuario, req);
    }

    @PostMapping("/password")
    public Map<String, String> cambiarPassword(@AuthenticationPrincipal UserPrincipal usuario,
                                               @Valid @RequestBody CambiarPasswordRequest req) {
        service.cambiarPassword(usuario, req);
        return Map.of("message", "Contraseña actualizada correctamente.");
    }
}