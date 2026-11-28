package mx.huaxyacac.bico.reservas;

import java.time.LocalDateTime;
import java.util.List;
import mx.huaxyacac.bico.reservas.DisponibilidadRepository.BicicletaDisponibleDto;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/disponibilidad")
public class DisponibilidadController {

    private final DisponibilidadService service;

    public DisponibilidadController(DisponibilidadService service) {
        this.service = service;
    }

    @GetMapping
    public List<BicicletaDisponibleDto> disponibilidad(
            @RequestParam Long idTipo,
            @RequestParam Long idSucursal,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime inicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fin) {
        return service.consultar(idTipo, idSucursal, inicio, fin);
    }
}