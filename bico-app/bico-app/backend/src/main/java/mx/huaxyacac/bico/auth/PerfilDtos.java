package mx.huaxyacac.bico.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public final class PerfilDtos {
    private PerfilDtos() {}

    public record ContactoEmergenciaDto(
            Long idContacto,
            String nombre,
            String apellidos,
            String parentesco,
            String telefono,
            String correo
    ) {}

    public record IdentificacionDto(
            Long idIdentificacion,
            Long idTipoIdentificacion,
            String tipoNombre,
            String numero,
            boolean esPrincipal
    ) {}

    public record EmpleadoInfoDto(
            Long idEmpleado,
            String sucursal
    ) {}

    public record PerfilResponse(
            Long idUsuario,
            String nombres,
            String apellidos,
            String correo,
            String telefono,
            String rol,
            LocalDate fechaNacimiento,
            Long idPais,
            String paisNombre,
            ContactoEmergenciaDto contactoEmergencia,
            List<IdentificacionDto> identificaciones,
            EmpleadoInfoDto empleado
    ) {}

    public record ContactoEmergenciaInput(
            @NotBlank(message = "El nombre del contacto de emergencia es obligatorio.") String nombre,
            String apellidos,
            @NotBlank(message = "El parentesco es obligatorio.") String parentesco,
            @NotBlank(message = "El teléfono del contacto de emergencia es obligatorio.") String telefono,
            String correo
    ) {}

    public record IdentificacionInput(
            Long idIdentificacion,
            Long idTipoIdentificacion,
            String numero
    ) {}

    public record ActualizarPerfilRequest(
            @NotBlank(message = "El nombre es obligatorio.") String nombres,
            @NotBlank(message = "Los apellidos son obligatorios.") String apellidos,
            @NotBlank(message = "El teléfono es obligatorio.") String telefono,
            LocalDate fechaNacimiento,
            Long idPais,
            @Valid ContactoEmergenciaInput contactoEmergencia,
            @Valid IdentificacionInput identificacion
    ) {}

    public record CambiarPasswordRequest(
            @NotBlank(message = "Ingresa tu contraseña actual.") String passwordActual,
            @NotBlank(message = "Ingresa la nueva contraseña.")
            @Size(min = 8, message = "La nueva contraseña debe tener al menos 8 caracteres.") String passwordNueva
    ) {}
}