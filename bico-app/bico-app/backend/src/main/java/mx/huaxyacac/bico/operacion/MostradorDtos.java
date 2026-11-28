package mx.huaxyacac.bico.operacion;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class MostradorDtos {
    private MostradorDtos() {}

    // --- JR-12: Agenda del día ---
    public record AgendaReservaDto(
            Long idReserva,
            String folio,
            String estado,
            LocalDateTime inicioProgramado,
            LocalDateTime finProgramado,
            LocalDateTime entregaReal,
            LocalDateTime devolucionReal,
            String cliente,
            String correoCliente,
            String sucursalRecogida,
            String sucursalDevolucion,
            long numBicicletas,
            BigDecimal totalEstimado,
            BigDecimal ingresoNeto,
            String tipoOperacionDia
    ) {}

    // --- Detalle completo de reserva para Mostrador (JR-13 / JR-14) ---
    public record PuntoInspeccionDto(
            Long idPuntoInspeccion,
            String nombre,
            String descripcion
    ) {}

    public record BiciReservaMostradorDto(
            Long idDetalleReserva,
            Long idBicicleta,
            String codigoInterno,
            String numeroSerie,
            Long idTipoBicicleta,
            String tipoNombre,
            boolean esElectrica,
            String marca,
            String modelo,
            String color,
            String tallaCuadro,
            Long idEstadoBicicleta,
            String estadoNombre,
            boolean permiteRenta,
            BigDecimal depositoAplicado,
            BigDecimal subtotal,
            List<PuntoInspeccionDto> puntosInspeccion
    ) {}

    public record BiciReemplazoDto(
            Long idBicicleta,
            String codigoInterno,
            String marca,
            String modelo,
            String color,
            String tallaCuadro
    ) {}

    public record DetalleRevisionItemDto(
            Long idDetalleRevision,
            Long idPuntoInspeccion,
            String puntoNombre,
            String resultado,
            String comentario
    ) {}

    public record RevisionMostradorDto(
            Long idRevision,
            Long idBicicleta,
            String codigoInterno,
            String tipoRevision,
            LocalDateTime fechaHora,
            String resultadoGeneral,
            String observaciones,
            List<DetalleRevisionItemDto> detalles
    ) {}

    public record CargoMostradorDto(
            Long idCargo,
            Long idDetalleReserva,
            String codigoInterno,
            String tipo,
            Integer minutosRetraso,
            String descripcion,
            BigDecimal monto,
            LocalDateTime fechaHora
    ) {}

    public record PagoMostradorDto(
            Long idPago,
            String concepto,
            BigDecimal monto,
            String metodo,
            String ultimos4,
            String referencia,
            LocalDateTime fechaHora
    ) {}

    public record DetalleReservaMostradorResponse(
            Long idReserva,
            String folio,
            String estado,
            LocalDateTime inicioProgramado,
            LocalDateTime finProgramado,
            LocalDateTime entregaReal,
            LocalDateTime devolucionReal,
            Long idSucursalRecogida,
            String sucursalRecogida,
            Long idSucursalDevolucion,
            String sucursalDevolucion,
            String sucursalDevolucionReal,
            Long idCliente,
            String clienteNombre,
            String clienteCorreo,
            String clienteTelefono,
            String tipoIdentificacion,
            String numeroIdentificacion,
            String contactoEmergencia,
            BigDecimal totalEstimado,
            BigDecimal totalPagado,
            BigDecimal saldoPendiente,
            BigDecimal depositoTotal,
            BigDecimal totalCargos,
            List<BiciReservaMostradorDto> bicicletas,
            List<RevisionMostradorDto> revisiones,
            List<CargoMostradorDto> cargos,
            List<PagoMostradorDto> pagos
    ) {}

    // --- JR-13: Checklist de entrega / devolución ---
    public record PuntoChecklistInput(
            @NotNull(message = "El punto de inspección es obligatorio.") Long idPuntoInspeccion,
            @NotBlank(message = "El resultado es obligatorio.")
            @Pattern(regexp = "^(CORRECTO|REQUIERE_AJUSTE|FALLA)$",
                     message = "Resultado inválido (CORRECTO, REQUIERE_AJUSTE o FALLA).")
            String resultado,
            String comentario
    ) {}

    public record RegistrarRevisionRequest(
            @NotNull(message = "Selecciona la bicicleta.") Long idBicicleta,
            @NotBlank(message = "El tipo de revisión es obligatorio.")
            @Pattern(regexp = "^(ENTREGA|DEVOLUCION)$", message = "Tipo inválido (ENTREGA o DEVOLUCION).")
            String tipoRevision,
            String observaciones,
            @NotEmpty(message = "Debes evaluar todos los puntos de inspección.")
            @Valid List<PuntoChecklistInput> puntos
    ) {}

    public record ReemplazarBicicletaRequest(
            @NotNull(message = "Indica el detalle de reserva.") Long idDetalleReserva,
            @NotNull(message = "Selecciona la bicicleta de reemplazo.") Long idBicicletaNueva
    ) {}

    // --- JR-13: Entrega ---
    public record RegistrarEntregaRequest(
            @NotBlank(message = "Selecciona el método de pago del saldo.")
            @Pattern(regexp = "^(EFECTIVO|TARJETA|TRANSFERENCIA)$")
            String metodoSaldo,
            @NotBlank(message = "Selecciona el método de pago del depósito.")
            @Pattern(regexp = "^(EFECTIVO|TARJETA|TRANSFERENCIA)$")
            String metodoDeposito,
            @Pattern(regexp = "^$|^[0-9]{4}$", message = "Los últimos 4 dígitos deben ser numéricos.")
            String ultimos4Saldo,
            @Pattern(regexp = "^$|^[0-9]{4}$", message = "Los últimos 4 dígitos deben ser numéricos.")
            String ultimos4Deposito
    ) {}

    // --- JR-14: Cargo por daño y Devolución ---
    public record RegistrarCargoDanoRequest(
            @NotNull(message = "Selecciona la bicicleta afectada.") Long idDetalleReserva,
            Long idDetalleRevision,
            @NotBlank(message = "Describe el daño encontrado.") String descripcion,
            @NotNull(message = "Indica el monto del cargo.")
            @DecimalMin(value = "0.01", message = "El monto debe ser mayor a 0.")
            BigDecimal monto
    ) {}

    public record RegistrarDevolucionRequest(
            @NotNull(message = "Selecciona la sucursal donde se recibe.") Long idSucursalDevolucionReal,
            @NotBlank(message = "Selecciona el método de liquidación.")
            @Pattern(regexp = "^(EFECTIVO|TARJETA|TRANSFERENCIA)$")
            String metodoLiquidacion,
            @NotNull(message = "Indica la fecha y hora real de devolución.")
            LocalDateTime devolucionReal
    ) {}

    public record LiquidacionDevolucionResponse(
            String folio,
            String estadoReserva,
            LocalDateTime finProgramado,
            LocalDateTime devolucionReal,
            long minutosRetraso,
            BigDecimal depositoRetenidoInicial,
            BigDecimal totalCargosRetraso,
            BigDecimal totalCargosDano,
            BigDecimal totalCargos,
            BigDecimal depositoDevuelto,
            BigDecimal saldoPorCobrarCliente
    ) {}
}