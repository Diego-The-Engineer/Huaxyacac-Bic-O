package mx.huaxyacac.bico.operacion;

import java.util.List;
import java.util.Map;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.db.DbContext;
import mx.huaxyacac.bico.operacion.AdminDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final AdminRepository repo;
    private final DbContext dbContext;
    private final PasswordEncoder passwordEncoder;

    public AdminService(AdminRepository repo, DbContext dbContext, PasswordEncoder passwordEncoder) {
        this.repo = repo;
        this.dbContext = dbContext;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerCatalogosAuxiliares() {
        return Map.of(
                "estadosBicicleta", repo.listarEstadosBicicleta(),
                "regiones", repo.listarRegiones()
        );
    }

    // ==================== 16a: BICICLETAS ====================

    @Transactional(readOnly = true)
    public List<BicicletaAdminDto> listarBicicletas() {
        return repo.listarBicicletas();
    }

    @Transactional
    public void crearBicicleta(UserPrincipal admin, GuardarBicicletaRequest req) {
        boolean esElectrica = repo.tipoEsElectrica(req.idTipoBicicleta());
        validarBateriaElectrica(esElectrica, req);

        dbContext.fijarUsuario(admin.idUsuario());
        Long idEstado = req.idEstadoBicicleta() != null
                ? req.idEstadoBicicleta()
                : repo.obtenerIdEstadoDisponible();

        Long idBicicleta = repo.insertarBicicleta(req, idEstado);
        if (esElectrica && idBicicleta != null) {
            repo.guardarDatosElectrica(idBicicleta, req.autonomiaKm(), req.capacidadBateriaWh());
        }
    }

    @Transactional
    public void actualizarBicicleta(UserPrincipal admin, Long idBicicleta, GuardarBicicletaRequest req) {
        boolean esElectrica = repo.tipoEsElectrica(req.idTipoBicicleta());
        validarBateriaElectrica(esElectrica, req);

        dbContext.fijarUsuario(admin.idUsuario());
        repo.actualizarBicicleta(idBicicleta, req);
        if (esElectrica) {
            repo.guardarDatosElectrica(idBicicleta, req.autonomiaKm(), req.capacidadBateriaWh());
        } else {
            repo.eliminarDatosElectrica(idBicicleta);
        }
    }

    @Transactional
    public void cambiarEstadoBicicleta(UserPrincipal admin, Long idBicicleta, CambiarEstadoBicicletaRequest req) {
        dbContext.fijarUsuario(admin.idUsuario(), req.motivo().trim());
        repo.llamarSpCambiarEstadoBicicleta(idBicicleta, req.idEstadoNuevo(), admin.idUsuario(), req.motivo());
    }

    private void validarBateriaElectrica(boolean esElectrica, GuardarBicicletaRequest req) {
        if (esElectrica) {
            if (req.autonomiaKm() == null || req.autonomiaKm() <= 0
                    || req.capacidadBateriaWh() == null || req.capacidadBateriaWh() <= 0) {
                throw ApiException.reglaNegocio(
                        "Para bicicletas eléctricas debes indicar autonomía (km) y capacidad de batería (Wh) mayores a 0."
                );
            }
        }
    }

    // ==================== 16b: TARIFAS ====================

    @Transactional(readOnly = true)
    public List<TarifaHistorialDto> listarTarifas() {
        return repo.listarTarifas();
    }

    @Transactional
    public Map<String, Object> cambiarTarifa(UserPrincipal admin, CambiarTarifaRequest req) {
        dbContext.fijarUsuario(admin.idUsuario());
        Long idTarifa = repo.llamarSpCambiarTarifa(req);
        return Map.of(
                "idTarifa", idTarifa != null ? idTarifa : 0L,
                "message", "Nueva tarifa registrada y vigencia anterior cerrada."
        );
    }

    // ==================== 16c: TEMPORADAS, TIPOS, SUCURSALES ====================

    @Transactional(readOnly = true)
    public List<TemporadaAdminDto> listarTemporadas() {
        return repo.listarTemporadas();
    }

    @Transactional
    public void crearTemporada(UserPrincipal admin, GuardarTemporadaRequest req) {
        if (req.fechaFin().isBefore(req.fechaInicio())) {
            throw ApiException.reglaNegocio("La fecha de fin no puede ser anterior a la fecha de inicio.");
        }
        dbContext.fijarUsuario(admin.idUsuario());
        repo.crearTemporada(req);
    }

    @Transactional
    public void actualizarTemporada(UserPrincipal admin, Long id, GuardarTemporadaRequest req) {
        if (req.fechaFin().isBefore(req.fechaInicio())) {
            throw ApiException.reglaNegocio("La fecha de fin no puede ser anterior a la fecha de inicio.");
        }
        dbContext.fijarUsuario(admin.idUsuario());
        repo.actualizarTemporada(id, req);
    }

    @Transactional
    public void eliminarTemporada(UserPrincipal admin, Long id) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.eliminarTemporada(id);
    }

    @Transactional(readOnly = true)
    public List<TipoBicicletaAdminDto> listarTiposBicicleta() {
        return repo.listarTiposBicicleta();
    }

    @Transactional
    public void crearTipoBicicleta(UserPrincipal admin, GuardarTipoBicicletaRequest req) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.crearTipoBicicleta(req);
    }

    @Transactional
    public void actualizarTipoBicicleta(UserPrincipal admin, Long id, GuardarTipoBicicletaRequest req) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.actualizarTipoBicicleta(id, req);
    }

    @Transactional(readOnly = true)
    public List<SucursalAdminDto> listarSucursales() {
        return repo.listarSucursales();
    }

    @Transactional
    public void crearSucursal(UserPrincipal admin, GuardarSucursalRequest req) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.crearSucursal(req);
    }

    @Transactional
    public void actualizarSucursal(UserPrincipal admin, Long id, GuardarSucursalRequest req) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.actualizarSucursal(id, req);
    }

    @Transactional(readOnly = true)
    public List<HorarioDto> listarHorariosSucursal(Long idSucursal) {
        return repo.listarHorariosSucursal(idSucursal);
    }

    @Transactional
    public void guardarHorario(UserPrincipal admin, Long idSucursal, GuardarHorarioRequest req) {
        if (req.horaCierre().compareTo(req.horaApertura()) <= 0) {
            throw ApiException.reglaNegocio("La hora de cierre debe ser posterior a la hora de apertura.");
        }
        dbContext.fijarUsuario(admin.idUsuario());
        repo.guardarHorario(idSucursal, req);
    }

    @Transactional
    public void eliminarHorario(UserPrincipal admin, Long idHorario) {
        dbContext.fijarUsuario(admin.idUsuario());
        repo.eliminarHorario(idHorario);
    }

    // ==================== 16d: USUARIOS Y EMPLEADOS ====================

    @Transactional(readOnly = true)
    public List<UsuarioAdminDto> listarUsuarios() {
        return repo.listarUsuarios();
    }

    @Transactional
    public void crearEmpleado(UserPrincipal admin, CrearEmpleadoRequest req) {
        if (repo.existeCorreo(req.correo())) {
            throw ApiException.reglaNegocio("Ya existe una cuenta registrada con ese correo electrónico.");
        }
        dbContext.fijarUsuario(admin.idUsuario());
        Long idRolEmpleado = repo.obtenerIdRolEmpleado();
        String hash = passwordEncoder.encode(req.password());
        repo.crearEmpleado(req, hash, idRolEmpleado);
    }

    @Transactional
    public void cambiarEstadoCuenta(UserPrincipal admin, Long idUsuario, CambiarEstadoCuentaRequest req) {
        if (admin.idUsuario().equals(idUsuario) && "BLOQUEADA".equals(req.estadoCuenta())) {
            throw ApiException.reglaNegocio("No puedes bloquear tu propia cuenta de administrador.");
        }
        dbContext.fijarUsuario(admin.idUsuario());
        repo.actualizarEstadoCuenta(idUsuario, req.estadoCuenta());
    }
}