package mx.huaxyacac.bico.operacion;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.operacion.ReportesDtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportesService {

    private final ReportesRepository repo;

    public ReportesService(ReportesRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public ReporteIngresosResponse obtenerIngresos(LocalDate desde, LocalDate hasta) {
        if (desde != null && hasta != null && hasta.isBefore(desde)) {
            throw ApiException.reglaNegocio("La fecha 'hasta' no puede ser anterior a 'desde'.");
        }

        String desdeIso = desde != null ? desde.toString() : null;
        String hastaIso = hasta != null ? hasta.toString() : null;

        List<IngresoRollupRow> filas = repo.consultarIngresosRollup(desdeIso, hastaIso);

        // nivel_rollup = 3 corresponde a GROUP BY mes (sin desglose de sucursal/tipo)
        List<IngresoMensualChartDto> serieMensual = filas.stream()
                .filter(f -> f.nivelRollup() == 3)
                .map(f -> new IngresoMensualChartDto(f.mes(), f.totalReservas(), f.ingresoRenta()))
                .toList();

        // nivel_rollup = 7 corresponde al TOTAL GENERAL del ROLLUP
        IngresoRollupRow totalGeneral = filas.stream()
                .filter(f -> f.nivelRollup() == 7)
                .findFirst()
                .orElse(null);

        BigDecimal totalIngresos = totalGeneral != null ? totalGeneral.ingresoRenta() : BigDecimal.ZERO;
        long totalReservas = totalGeneral != null ? totalGeneral.totalReservas() : 0L;

        return new ReporteIngresosResponse(totalIngresos, totalReservas, serieMensual, filas);
    }

    @Transactional(readOnly = true)
    public List<RankingBicicletaDto> obtenerRankingBicicletas() {
        return repo.consultarRankingBicicletas();
    }

    @Transactional(readOnly = true)
    public List<OcupacionSucursalDto> obtenerOcupacion() {
        return repo.consultarOcupacionSucursales();
    }

    @Transactional(readOnly = true)
    public List<ResumenEstadoReservaDto> obtenerResumenEstados() {
        return repo.consultarResumenEstados();
    }

    @Transactional(readOnly = true)
    public List<AlertaRevisionDto> obtenerAlertasRevision() {
        return repo.consultarAlertasRevision();
    }
}