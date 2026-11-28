package mx.huaxyacac.bico.operacion;

import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import mx.huaxyacac.bico.operacion.MostradorDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/mostrador")
public class MostradorController {

    private final MostradorService service;

    public MostradorController(MostradorService service) {
        this.service = service;
    }

    @GetMapping("/agenda")
    public List<AgendaReservaDto> agenda(
            @RequestParam Long idSucursal,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha) {
        return service.obtenerAgenda(idSucursal, fecha);
    }

    @GetMapping("/reservas/{folio}")
    public DetalleReservaMostradorResponse detalleReserva(@PathVariable String folio) {
        return service.obtenerDetalleReserva(folio);
    }

    @GetMapping("/reservas/{folio}/reemplazos")
    public List<BiciReemplazoDto> reemplazos(@PathVariable String folio, @RequestParam Long idTipoBicicleta) {
        return service.obtenerReemplazosDisponibles(folio, idTipoBicicleta);
    }

    @PostMapping("/reservas/{folio}/reemplazar")
    public DetalleReservaMostradorResponse reemplazar(@AuthenticationPrincipal UserPrincipal usuario,
                                                      @PathVariable String folio,
                                                      @Valid @RequestBody ReemplazarBicicletaRequest req) {
        return service.reemplazarBicicleta(usuario, folio, req);
    }

    @PostMapping("/reservas/{folio}/revisiones")
    public DetalleReservaMostradorResponse registrarRevision(@AuthenticationPrincipal UserPrincipal usuario,
                                                             @PathVariable String folio,
                                                             @Valid @RequestBody RegistrarRevisionRequest req) {
        return service.registrarRevision(usuario, folio, req);
    }

    @PostMapping("/reservas/{folio}/entrega")
    public DetalleReservaMostradorResponse entrega(@AuthenticationPrincipal UserPrincipal usuario,
                                                   @PathVariable String folio,
                                                   @Valid @RequestBody RegistrarEntregaRequest req) {
        return service.registrarEntrega(usuario, folio, req);
    }

    @PostMapping("/reservas/{folio}/cargos-dano")
    public DetalleReservaMostradorResponse cargoDano(@AuthenticationPrincipal UserPrincipal usuario,
                                                     @PathVariable String folio,
                                                     @Valid @RequestBody RegistrarCargoDanoRequest req) {
        return service.registrarCargoDano(usuario, folio, req);
    }

    @PostMapping("/reservas/{folio}/devolucion")
    public LiquidacionDevolucionResponse devolucion(@AuthenticationPrincipal UserPrincipal usuario,
                                                    @PathVariable String folio,
                                                    @Valid @RequestBody RegistrarDevolucionRequest req) {
        return service.registrarDevolucion(usuario, folio, req);
    }
}