package mx.huaxyacac.bico.operacion;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import mx.huaxyacac.bico.operacion.AdminDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService service;

    public AdminController(AdminService service) {
        this.service = service;
    }

    @GetMapping("/catalogos")
    public Map<String, Object> catalogos() {
        return service.obtenerCatalogosAuxiliares();
    }

    // --- 16a: Bicicletas ---
    @GetMapping("/bicicletas")
    public List<BicicletaAdminDto> listarBicicletas() {
        return service.listarBicicletas();
    }

    @PostMapping("/bicicletas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> crearBicicleta(@AuthenticationPrincipal UserPrincipal admin,
                                              @Valid @RequestBody GuardarBicicletaRequest req) {
        service.crearBicicleta(admin, req);
        return Map.of("message", "Bicicleta registrada correctamente.");
    }

    @PutMapping("/bicicletas/{id}")
    public Map<String, String> actualizarBicicleta(@AuthenticationPrincipal UserPrincipal admin,
                                                   @PathVariable Long id,
                                                   @Valid @RequestBody GuardarBicicletaRequest req) {
        service.actualizarBicicleta(admin, id, req);
        return Map.of("message", "Bicicleta actualizada correctamente.");
    }

    @PatchMapping("/bicicletas/{id}/estado")
    public Map<String, String> cambiarEstadoBicicleta(@AuthenticationPrincipal UserPrincipal admin,
                                                      @PathVariable Long id,
                                                      @Valid @RequestBody CambiarEstadoBicicletaRequest req) {
        service.cambiarEstadoBicicleta(admin, id, req);
        return Map.of("message", "Estado de la bicicleta actualizado y registrado en historial.");
    }

    // --- 16b: Tarifas ---
    @GetMapping("/tarifas")
    public List<TarifaHistorialDto> listarTarifas() {
        return service.listarTarifas();
    }

    @PostMapping("/tarifas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> cambiarTarifa(@AuthenticationPrincipal UserPrincipal admin,
                                             @Valid @RequestBody CambiarTarifaRequest req) {
        return service.cambiarTarifa(admin, req);
    }

    // --- 16c: Temporadas, Tipos y Sucursales ---
    @GetMapping("/temporadas")
    public List<TemporadaAdminDto> listarTemporadas() {
        return service.listarTemporadas();
    }

    @PostMapping("/temporadas")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> crearTemporada(@AuthenticationPrincipal UserPrincipal admin,
                                              @Valid @RequestBody GuardarTemporadaRequest req) {
        service.crearTemporada(admin, req);
        return Map.of("message", "Temporada creada correctamente.");
    }

    @PutMapping("/temporadas/{id}")
    public Map<String, String> actualizarTemporada(@AuthenticationPrincipal UserPrincipal admin,
                                                   @PathVariable Long id,
                                                   @Valid @RequestBody GuardarTemporadaRequest req) {
        service.actualizarTemporada(admin, id, req);
        return Map.of("message", "Temporada actualizada.");
    }

    @DeleteMapping("/temporadas/{id}")
    public Map<String, String> eliminarTemporada(@AuthenticationPrincipal UserPrincipal admin,
                                                 @PathVariable Long id) {
        service.eliminarTemporada(admin, id);
        return Map.of("message", "Temporada eliminada.");
    }

    @GetMapping("/tipos")
    public List<TipoBicicletaAdminDto> listarTipos() {
        return service.listarTiposBicicleta();
    }

    @PostMapping("/tipos")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> crearTipo(@AuthenticationPrincipal UserPrincipal admin,
                                         @Valid @RequestBody GuardarTipoBicicletaRequest req) {
        service.crearTipoBicicleta(admin, req);
        return Map.of("message", "Tipo de bicicleta registrado.");
    }

    @PutMapping("/tipos/{id}")
    public Map<String, String> actualizarTipo(@AuthenticationPrincipal UserPrincipal admin,
                                              @PathVariable Long id,
                                              @Valid @RequestBody GuardarTipoBicicletaRequest req) {
        service.actualizarTipoBicicleta(admin, id, req);
        return Map.of("message", "Tipo de bicicleta actualizado.");
    }

    @GetMapping("/sucursales")
    public List<SucursalAdminDto> listarSucursales() {
        return service.listarSucursales();
    }

    @PostMapping("/sucursales")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> crearSucursal(@AuthenticationPrincipal UserPrincipal admin,
                                             @Valid @RequestBody GuardarSucursalRequest req) {
        service.crearSucursal(admin, req);
        return Map.of("message", "Sucursal registrada.");
    }

    @PutMapping("/sucursales/{id}")
    public Map<String, String> actualizarSucursal(@AuthenticationPrincipal UserPrincipal admin,
                                                  @PathVariable Long id,
                                                  @Valid @RequestBody GuardarSucursalRequest req) {
        service.actualizarSucursal(admin, id, req);
        return Map.of("message", "Sucursal actualizada.");
    }

    @GetMapping("/sucursales/{id}/horarios")
    public List<HorarioDto> listarHorarios(@PathVariable Long id) {
        return service.listarHorariosSucursal(id);
    }

    @PostMapping("/sucursales/{id}/horarios")
    public Map<String, String> guardarHorario(@AuthenticationPrincipal UserPrincipal admin,
                                              @PathVariable Long id,
                                              @Valid @RequestBody GuardarHorarioRequest req) {
        service.guardarHorario(admin, id, req);
        return Map.of("message", "Horario guardado.");
    }

    @DeleteMapping("/horarios/{idHorario}")
    public Map<String, String> eliminarHorario(@AuthenticationPrincipal UserPrincipal admin,
                                               @PathVariable Long idHorario) {
        service.eliminarHorario(admin, idHorario);
        return Map.of("message", "Horario eliminado.");
    }

    // --- 16d: Usuarios ---
    @GetMapping("/usuarios")
    public List<UsuarioAdminDto> listarUsuarios() {
        return service.listarUsuarios();
    }

    @PostMapping("/usuarios/empleados")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> crearEmpleado(@AuthenticationPrincipal UserPrincipal admin,
                                             @Valid @RequestBody CrearEmpleadoRequest req) {
        service.crearEmpleado(admin, req);
        return Map.of("message", "Empleado dado de alta correctamente.");
    }

    @PatchMapping("/usuarios/{id}/estado")
    public Map<String, String> cambiarEstadoCuenta(@AuthenticationPrincipal UserPrincipal admin,
                                                   @PathVariable Long id,
                                                   @Valid @RequestBody CambiarEstadoCuentaRequest req) {
        service.cambiarEstadoCuenta(admin, id, req);
        return Map.of("message", "Estado de cuenta actualizado.");
    }
}