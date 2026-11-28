package mx.huaxyacac.bico.operacion;

import java.time.LocalDate;
import java.util.List;
import mx.huaxyacac.bico.operacion.ReportesDtos.*;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reportes")
@PreAuthorize("hasRole('ADMIN')")
public class ReportesController {

    private final ReportesService service;

    public ReportesController(ReportesService service) {
        this.service = service;
    }

    @GetMapping("/ingresos")
    public ReporteIngresosResponse ingresos(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return service.obtenerIngresos(desde, hasta);
    }

    @GetMapping("/ranking-bicicletas")
    public List<RankingBicicletaDto> ranking() {
        return service.obtenerRankingBicicletas();
    }

    @GetMapping("/ocupacion")
    public List<OcupacionSucursalDto> ocupacion() {
        return service.obtenerOcupacion();
    }

    @GetMapping("/resumen-estados")
    public List<ResumenEstadoReservaDto> resumenEstados() {
        return service.obtenerResumenEstados();
    }

    @GetMapping("/alertas-revision")
    public List<AlertaRevisionDto> alertas() {
        return service.obtenerAlertasRevision();
    }
}