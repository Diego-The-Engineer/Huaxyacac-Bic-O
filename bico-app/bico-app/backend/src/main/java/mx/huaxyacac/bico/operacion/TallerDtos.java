package mx.huaxyacac.bico.operacion;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class TallerDtos {
    private TallerDtos() {}

    public record RefaccionDto(
            Long idRefaccion,
            String descripcion,
            Integer cantidad,
            BigDecimal costoUnitario,
            BigDecimal subtotal
    ) {}

    public record OrdenAbiertaDto(
            Long idOrdenMantenimiento,
            Long idRevision,
            String responsable,
            String descripcionTrabajo,
            BigDecimal costoManoObra,
            LocalDateTime fechaInicio,
            BigDecimal totalRefacciones,
            BigDecimal costoTotalAcumulado,
            List<RefaccionDto> refacciones
    ) {}

    public record BicicletaTallerDto(
            Long idBicicleta,
            String codigoInterno,
            String numeroSerie,
            String tipoBicicleta,
            String marca,
            String modelo,
            String color,
            String sucursalActual,
            String estado,
            Long ultimaRevisionConFallaId,
            String resumenUltimaRevision,
            OrdenAbiertaDto ordenAbierta
    ) {}

    public record AbrirOrdenRequest(
            @NotNull(message = "Selecciona la bicicleta.") Long idBicicleta,
            Long idRevision,
            @NotBlank(message = "Describe el trabajo a realizar.") String descripcionTrabajo,
            @NotNull(message = "Indica el costo estimado de mano de obra.")
            @DecimalMin(value = "0.0", message = "La mano de obra no puede ser negativa.")
            BigDecimal costoManoObra
    ) {}

    public record AgregarRefaccionRequest(
            @NotBlank(message = "La descripción de la refacción es obligatoria.") String descripcion,
            @NotNull(message = "La cantidad es obligatoria.")
            @Min(value = 1, message = "La cantidad debe ser al menos 1.")
            Integer cantidad,
            @NotNull(message = "El costo unitario es obligatorio.")
            @DecimalMin(value = "0.0", message = "El costo unitario no puede ser negativo.")
            BigDecimal costoUnitario
    ) {}

    public record CerrarOrdenRequest(
            @NotBlank(message = "Selecciona el resultado del cierre.")
            @Pattern(regexp = "^(DISPONIBLE|FUERA_SERVICIO|BAJA)$",
                     message = "Resultado inválido (DISPONIBLE, FUERA_SERVICIO o BAJA).")
            String resultado,
            @NotNull(message = "Confirma el costo final de mano de obra.")
            @DecimalMin(value = "0.0", message = "La mano de obra no puede ser negativa.")
            BigDecimal costoManoObra
    ) {}
}