package mx.huaxyacac.bico.operacion;

import java.util.List;
import java.util.Map;
import mx.huaxyacac.bico.db.DbContext;
import mx.huaxyacac.bico.operacion.TallerDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TallerService {

    private final TallerRepository repo;
    private final DbContext dbContext;

    public TallerService(TallerRepository repo, DbContext dbContext) {
        this.repo = repo;
        this.dbContext = dbContext;
    }

    @Transactional(readOnly = true)
    public List<BicicletaTallerDto> listarBicicletas() {
        return repo.listarBicicletasEnTaller();
    }

    @Transactional
    public Map<String, Object> abrirOrden(UserPrincipal empleado, AbrirOrdenRequest req) {
        dbContext.fijarUsuario(empleado.idUsuario());
        Long idOrden = repo.llamarSpAbrirOrden(
                req.idBicicleta(),
                req.idRevision(),
                empleado.idUsuario(),
                req.descripcionTrabajo(),
                req.costoManoObra()
        );
        return Map.of(
                "idOrden", idOrden != null ? idOrden : 0L,
                "message", "Orden de mantenimiento abierta correctamente."
        );
    }

    @Transactional
    public void agregarRefaccion(UserPrincipal empleado, Long idOrden, AgregarRefaccionRequest req) {
        dbContext.fijarUsuario(empleado.idUsuario());
        repo.insertarRefaccion(idOrden, req.descripcion(), req.cantidad(), req.costoUnitario());
    }

    @Transactional
    public void cerrarOrden(UserPrincipal empleado, Long idOrden, CerrarOrdenRequest req) {
        dbContext.fijarUsuario(empleado.idUsuario(), "Cierre de orden #" + idOrden + " con resultado " + req.resultado());
        repo.llamarSpCerrarMantenimiento(idOrden, req.resultado(), empleado.idUsuario(), req.costoManoObra());
    }
}