package mx.huaxyacac.bico.reservas;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class ReservaDtos {
    private ReservaDtos() {}

    public record CrearReservaRequest(
            @NotNull Long idSucursalRecogida,
            @NotNull Long idSucursalDevolucion,
            @NotNull LocalDateTime inicio,
            @NotNull LocalDateTime fin,
            @NotEmpty @Size(max = 5, message = "Una reserva incluye de 1 a 5 bicicletas") List<@NotNull Long> bicicletas) {}


    public record CotizacionDto(Long idTipo, String tipo, int cantidad, long minutos,
                                BigDecimal precioHoraBase, BigDecimal precioDiaBase,
                                String temporada, BigDecimal porcentajeTemporada,
                                BigDecimal subtotalPorBicicleta, BigDecimal total,
                                BigDecimal anticipo, BigDecimal depositoPorBicicleta, BigDecimal depositoTotal) {}


    public record AnticipoRequest(
            @NotBlank @Pattern(regexp = "(?i)TARJETA|EFECTIVO|TRANSFERENCIA",
                    message = "El método debe ser TARJETA, EFECTIVO o TRANSFERENCIA") String metodo,
            @Pattern(regexp = "^$|\\d{4}", message = "ultimos4 debe contener exactamente 4 dígitos") String ultimos4) {}

    public record ComprobanteAnticipoDto(String folio, String metodo, String referencia,
                                         BigDecimal total, BigDecimal anticipo, BigDecimal saldo) {}

    public record ReservaResumenDto(Long idReserva, String folio, String estado,
                                    String sucursalRecogida, String sucursalDevolucion,
                                    LocalDateTime inicioProgramado, LocalDateTime finProgramado,
                                    BigDecimal total, BigDecimal pagado, BigDecimal saldo) {}

    public record BicicletaReservaDto(Long idBicicleta, String codigo, String tipo,
                                      String marca, String modelo, String color, String talla) {}

    public record PagoReservaDto(Long idPago, String concepto, String metodo,
                                 String ultimos4, String referencia,
                                 BigDecimal monto, LocalDateTime fechaPago) {}

    public record ReservaDetalleDto(ReservaResumenDto resumen,
                                    List<BicicletaReservaDto> bicicletas,
                                    List<PagoReservaDto> pagos) {}


    public record CancelacionResponse(String folio, BigDecimal montoReembolso, BigDecimal montoRetenido) {}
}