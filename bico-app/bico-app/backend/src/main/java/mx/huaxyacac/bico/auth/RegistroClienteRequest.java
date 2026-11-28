package mx.huaxyacac.bico.auth;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;


public record RegistroClienteRequest (
    @NotBlank String nombres,
    @NotBlank String apellidos,
    @NotBlank @Email String correo,
    @NotBlank String telefono,
    @NotBlank @Size(min = 6) String password,
    @NotNull @Past LocalDate fechaNacimiento,
    @NotNull Long idPais,
    @NotNull Long idTipoIdentificacion,
    @NotBlank String numeroIdentificacion,
    @NotBlank String contactoNombre,
    String contactoApellidos,
    @NotBlank String contactoParentesco,
    @NotBlank String contactoTelefono
    
) {}
