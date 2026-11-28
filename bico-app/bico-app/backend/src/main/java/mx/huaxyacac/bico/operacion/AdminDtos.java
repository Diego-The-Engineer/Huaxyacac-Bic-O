package mx.huaxyacac.bico.operacion;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class AdminDtos {
    private AdminDtos() {}

    public record CatalogoItemDto(Long id, String nombre) {}

    // --- 16a: Bicicletas ---
    public record BicicletaAdminDto(
            Long idBicicleta,
            String codigoInterno,
            String numeroSerie,
            Long idTipoBicicleta,
            String tipoNombre,
            boolean esElectrica,
            Long idSucursalActual,
            String sucursalNombre,
            Long idEstadoBicicleta,
            String estadoNombre,
            String marca,
            String modelo,
            String rodada,
            String tallaCuadro,
            String color,
            Integer anio,
            LocalDate fechaAdquisicion,
            BigDecimal costoAdquisicion,
            String fotografia,
            Integer autonomiaKm,
            Integer capacidadBateriaWh
    ) {}

    public record GuardarBicicletaRequest(
            @NotBlank(message = "El código interno es obligatorio.")
            @Pattern(regexp = "^[A-Z]{3}-[0-9]{3}$", message = "El código debe tener formato AAA-000 (ej. URB-011).")
            String codigoInterno,
            @NotBlank(message = "El número de serie es obligatorio.") String numeroSerie,
            @NotNull(message = "Selecciona un tipo de bicicleta.") Long idTipoBicicleta,
            @NotNull(message = "Selecciona una sucursal.") Long idSucursalActual,
            Long idEstadoBicicleta,
            @NotBlank(message = "La marca es obligatoria.") String marca,
            @NotBlank(message = "El modelo es obligatorio.") String modelo,
            @NotBlank(message = "La rodada es obligatoria.") String rodada,
            @NotBlank(message = "La talla de cuadro es obligatoria.") String tallaCuadro,
            @NotBlank(message = "El color es obligatorio.") String color,
            @NotNull(message = "El año es obligatorio.")
            @Min(value = 1990, message = "El año mínimo es 1990.")
            @Max(value = 2100, message = "El año máximo es 2100.")
            Integer anio,
            @NotNull(message = "La fecha de adquisición es obligatoria.") LocalDate fechaAdquisicion,
            @NotNull(message = "El costo de adquisición es obligatorio.")
            @DecimalMin(value = "0.0", message = "El costo no puede ser negativo.")
            BigDecimal costoAdquisicion,
            String fotografia,
            Integer autonomiaKm,
            Integer capacidadBateriaWh
    ) {}

    public record CambiarEstadoBicicletaRequest(
            @NotNull(message = "Selecciona el nuevo estado.") Long idEstadoNuevo,
            @NotBlank(message = "Escribe el motivo del cambio de estado.") String motivo
    ) {}

    // --- 16b: Tarifas ---
    public record TarifaHistorialDto(
            Long idTarifa,
            Long idTipoBicicleta,
            String tipoNombre,
            BigDecimal precioHora,
            BigDecimal precioDia,
            LocalDate vigenteDesde,
            LocalDate vigenteHasta,
            boolean vigenteActual
    ) {}

    public record CambiarTarifaRequest(
            @NotNull(message = "Selecciona un tipo de bicicleta.") Long idTipoBicicleta,
            @NotNull(message = "El precio por hora es obligatorio.")
            @DecimalMin(value = "0.01", message = "El precio por hora debe ser mayor a 0.")
            BigDecimal precioHora,
            @NotNull(message = "El precio por día es obligatorio.")
            @DecimalMin(value = "0.01", message = "El precio por día debe ser mayor a 0.")
            BigDecimal precioDia,
            @NotNull(message = "La fecha de inicio de vigencia es obligatoria.")
            LocalDate vigenteDesde
    ) {}

    // --- 16c: Temporadas, Tipos y Sucursales + Horarios ---
    public record TemporadaAdminDto(
            Long idTemporada,
            String nombre,
            LocalDate fechaInicio,
            LocalDate fechaFin,
            BigDecimal porcentajeIncremento
    ) {}

    public record GuardarTemporadaRequest(
            @NotBlank(message = "El nombre de la temporada es obligatorio.") String nombre,
            @NotNull(message = "La fecha de inicio es obligatoria.") LocalDate fechaInicio,
            @NotNull(message = "La fecha de fin es obligatoria.") LocalDate fechaFin,
            @NotNull(message = "El porcentaje de incremento es obligatorio.")
            @DecimalMin(value = "0.0", message = "El incremento mínimo es 0%.")
            @DecimalMax(value = "100.0", message = "El incremento máximo es 100%.")
            BigDecimal porcentajeIncremento
    ) {}

    public record TipoBicicletaAdminDto(
            Long idTipoBicicleta,
            String nombre,
            String descripcion,
            BigDecimal depositoGarantia,
            Integer edadRecomendada,
            Integer estaturaRecomendadaCm,
            boolean esElectrica
    ) {}

    public record GuardarTipoBicicletaRequest(
            @NotBlank(message = "El nombre del tipo es obligatorio.") String nombre,
            String descripcion,
            @NotNull(message = "El depósito en garantía es obligatorio.")
            @DecimalMin(value = "0.0", message = "El depósito no puede ser negativo.")
            BigDecimal depositoGarantia,
            Integer edadRecomendada,
            Integer estaturaRecomendadaCm,
            boolean esElectrica
    ) {}

    public record HorarioDto(
            Long idHorario,
            Long idSucursal,
            Integer diaSemana,
            String horaApertura,
            String horaCierre
    ) {}

    public record GuardarHorarioRequest(
            @NotNull(message = "Selecciona el día de la semana.")
            @Min(1) @Max(7)
            Integer diaSemana,
            @NotBlank(message = "La hora de apertura es obligatoria.")
            @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9]$", message = "Formato HH:MM (24h).")
            String horaApertura,
            @NotBlank(message = "La hora de cierre es obligatoria.")
            @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9]$", message = "Formato HH:MM (24h).")
            String horaCierre
    ) {}

    public record SucursalAdminDto(
            Long idSucursal,
            String nombre,
            String direccion,
            String colonia,
            String telefono,
            BigDecimal latitud,
            BigDecimal longitud,
            String estado,
            Long idRegion,
            String regionNombre
    ) {}

    public record GuardarSucursalRequest(
            @NotBlank(message = "El nombre de la sucursal es obligatorio.") String nombre,
            @NotBlank(message = "La dirección es obligatoria.") String direccion,
            @NotBlank(message = "La colonia es obligatoria.") String colonia,
            @NotBlank(message = "El teléfono es obligatorio.") String telefono,
            @NotNull(message = "La latitud es obligatoria.") BigDecimal latitud,
            @NotNull(message = "La longitud es obligatoria.") BigDecimal longitud,
            @NotBlank(message = "El estado es obligatorio.") String estado,
            @NotNull(message = "Selecciona una región.") Long idRegion
    ) {}

    // --- 16d: Usuarios y Empleados ---
    public record UsuarioAdminDto(
            Long idUsuario,
            String nombres,
            String apellidos,
            String correo,
            String telefono,
            String rol,
            String estadoCuenta,
            LocalDateTime fechaAlta,
            Long idSucursal,
            String sucursalNombre
    ) {}

    public record CrearEmpleadoRequest(
            @NotBlank(message = "El nombre es obligatorio.") String nombres,
            @NotBlank(message = "Los apellidos son obligatorios.") String apellidos,
            @NotBlank(message = "El correo es obligatorio.")
            @Email(message = "Ingresa un correo electrónico válido.")
            String correo,
            @NotBlank(message = "El teléfono es obligatorio.") String telefono,
            @NotBlank(message = "La contraseña inicial es obligatoria.")
            @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres.")
            String password,
            @NotNull(message = "Selecciona la sucursal asignada.") Long idSucursal
    ) {}

    public record CambiarEstadoCuentaRequest(
            @NotBlank(message = "El estado de cuenta es obligatorio.")
            @Pattern(regexp = "^(ACTIVA|BLOQUEADA)$", message = "Estado inválido (ACTIVA o BLOQUEADA).")
            String estadoCuenta
    ) {}
}