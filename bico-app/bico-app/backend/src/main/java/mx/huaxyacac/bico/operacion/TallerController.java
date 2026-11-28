package mx.huaxyacac.bico.operacion;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import mx.huaxyacac.bico.operacion.TallerDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/taller")
public class TallerController {

    private final TallerService service;

    public TallerController(TallerService service) {
        this.service = service;
    }

    @GetMapping("/bicicletas")
    public List<BicicletaTallerDto> bicicletas() {
        return service.listarBicicletas();
    }

    @PostMapping("/ordenes")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> abrirOrden(@AuthenticationPrincipal UserPrincipal usuario,
                                          @Valid @RequestBody AbrirOrdenRequest req) {
        return service.abrirOrden(usuario, req);
    }

    @PostMapping("/ordenes/{id}/refacciones")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> agregarRefaccion(@AuthenticationPrincipal UserPrincipal usuario,
                                                @PathVariable Long id,
                                                @Valid @RequestBody AgregarRefaccionRequest req) {
        service.agregarRefaccion(usuario, id, req);
        return Map.of("message", "Refacción agregada a la orden.");
    }

    @PostMapping("/ordenes/{id}/cierre")
    public Map<String, String> cerrarOrden(@AuthenticationPrincipal UserPrincipal usuario,
                                           @PathVariable Long id,
                                           @Valid @RequestBody CerrarOrdenRequest req) {
        service.cerrarOrden(usuario, id, req);
        return Map.of("message", "Orden de mantenimiento cerrada correctamente.");
    }
}