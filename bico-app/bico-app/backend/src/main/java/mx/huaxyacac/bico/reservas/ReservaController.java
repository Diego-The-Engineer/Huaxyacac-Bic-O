package mx.huaxyacac.bico.reservas;

import jakarta.validation.Valid;
import java.time.LocalDateTime;
import java.util.List;
import mx.huaxyacac.bico.reservas.ReservaDtos.AnticipoRequest;
import mx.huaxyacac.bico.reservas.ReservaDtos.CancelacionResponse;
import mx.huaxyacac.bico.reservas.ReservaDtos.ComprobanteAnticipoDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.CotizacionDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.CrearReservaRequest;
import mx.huaxyacac.bico.reservas.ReservaDtos.ReservaDetalleDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.ReservaResumenDto;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reservas")
public class ReservaController {

    private final ReservaService service;

    public ReservaController(ReservaService service) {
        this.service = service;
    }

    @GetMapping("/cotizacion")
    public CotizacionDto cotizar(@RequestParam Long idTipo,
                                 @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime inicio,
                                 @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin,
                                 @RequestParam(defaultValue = "1") int cantidad) {
        return service.cotizar(idTipo, inicio, fin, cantidad);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservaRepository.ReservaCreada crear(@AuthenticationPrincipal UserPrincipal usuario,
                                                 @Valid @RequestBody CrearReservaRequest req) {
        return service.crear(usuario, req);
    }

    @PostMapping("/{folio}/anticipo")
    public ComprobanteAnticipoDto anticipo(@AuthenticationPrincipal UserPrincipal usuario,
                                           @PathVariable String folio,
                                           @Valid @RequestBody AnticipoRequest req) {
        return service.registrarAnticipo(usuario, folio, req);
    }

    @GetMapping("/mias")
    public List<ReservaResumenDto> mias(@AuthenticationPrincipal UserPrincipal usuario) {
        return service.misReservas(usuario);
    }

    @GetMapping("/{folio}")
    public ReservaDetalleDto detalle(@AuthenticationPrincipal UserPrincipal usuario,
                                     @PathVariable String folio) {
        return service.detalle(usuario, folio);
    }

    @PostMapping("/{folio}/cancelar")
    public CancelacionResponse cancelar(@AuthenticationPrincipal UserPrincipal usuario,
                                        @PathVariable String folio) {
        return service.cancelar(usuario, folio);
    }
}