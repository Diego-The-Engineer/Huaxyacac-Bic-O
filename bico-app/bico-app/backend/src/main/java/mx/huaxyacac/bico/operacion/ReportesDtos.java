package mx.huaxyacac.bico.operacion;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class ReportesDtos {
    private ReportesDtos() {}

    // --- Consulta #2: Ingresos ROLLUP por mes / sucursal / tipo ---
    public record IngresoRollupRow(
            String mes,
            String sucursal,
            String tipoBicicleta,
            int nivelRollup,
            long totalReservas,
            long unidadesRentadas,
            BigDecimal ingresoRenta
    ) {}

    public record IngresoMensualChartDto(
            String mes,
            long reservas,
            BigDecimal ingresoRenta
    ) {}

    public record ReporteIngresosResponse(
            BigDecimal totalIngresosPeriodo,
            long totalReservasPeriodo,
            List<IngresoMensualChartDto> serieMensual,
            List<IngresoRollupRow> detalleRollup
    ) {}

    // --- Consulta #3: Ranking de bicicletas más / menos rentadas ---
    public record RankingBicicletaDto(
            Long idBicicleta,
            String codigoInterno,
            String tipoBicicleta,
            String marca,
            String modelo,
            String sucursalActual,
            String estado,
            long vecesRentada,
            BigDecimal horasRentadas,
            BigDecimal ingresoGenerado
    ) {}

    // --- Consulta #7: Ocupación y estado de flotilla por sucursal ---
    public record OcupacionSucursalDto(
            Long idSucursal,
            String sucursal,
            long totalBicicletas,
            long disponibles,
            long enRenta,
            long enTaller,
            long fueraServicio,
            BigDecimal porcentajeOcupacion
    ) {}

    // --- Resumen por estado de reservas (V_RESUMEN_RESERVAS) ---
    public record ResumenEstadoReservaDto(
            String estado,
            long totalReservas,
            long totalBicicletas,
            BigDecimal totalEstimado,
            BigDecimal totalCargos,
            BigDecimal ingresoNeto
    ) {}

    // --- RN-15: Alerta de revisión periódica (> 15 días) ---
    public record AlertaRevisionDto(
            Long idBicicleta,
            String codigoInterno,
            String tipoBicicleta,
            String sucursalActual,
            String estado,
            LocalDate ultimaRevisionPeriodica,
            Integer diasSinRevision
    ) {}
}