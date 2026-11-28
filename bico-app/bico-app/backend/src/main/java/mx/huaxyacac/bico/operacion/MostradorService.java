package mx.huaxyacac.bico.operacion;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.db.DbContext;
import mx.huaxyacac.bico.operacion.MostradorDtos.*;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MostradorService {

    private final MostradorRepository repo;
    private final DbContext dbContext;

    public MostradorService(MostradorRepository repo, DbContext dbContext) {
        this.repo = repo;
        this.dbContext = dbContext;
    }

    @Transactional(readOnly = true)
    public List<AgendaReservaDto> obtenerAgenda(Long idSucursal, LocalDate fecha) {
        LocalDate dia = fecha != null ? fecha : LocalDate.now();
        return repo.consultarAgenda(idSucursal, dia);
    }

    @Transactional(readOnly = true)
    public DetalleReservaMostradorResponse obtenerDetalleReserva(String folio) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("No existe una reserva con el folio " + folio));

        var bicis = repo.listarBicicletasDeReserva(r.idReserva());
        var revisiones = repo.listarRevisionesDeReserva(r.idReserva());
        var cargos = repo.listarCargosDeReserva(r.idReserva());
        var pagos = repo.listarPagosDeReserva(r.idReserva());

        BigDecimal totalPagado = pagos.stream()
                .map(PagoMostradorDto::monto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal depositoTotal = bicis.stream()
                .map(BiciReservaMostradorDto::depositoAplicado)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCargos = cargos.stream()
                .map(CargoMostradorDto::monto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal saldoPendiente = r.totalEstimado().subtract(totalPagado).max(BigDecimal.ZERO);

        return new DetalleReservaMostradorResponse(
                r.idReserva(), r.folio(), r.estado(),
                r.inicioProgramado(), r.finProgramado(), r.entregaReal(), r.devolucionReal(),
                r.idSucursalRecogida(), r.sucursalRecogida(),
                r.idSucursalDevolucion(), r.sucursalDevolucion(), r.sucursalDevolucionReal(),
                r.idCliente(), r.clienteNombre(), r.clienteCorreo(), r.clienteTelefono(),
                r.tipoIdentificacion(), r.numeroIdentificacion(), r.contactoEmergencia(),
                r.totalEstimado(), totalPagado, saldoPendiente, depositoTotal, totalCargos,
                bicis, revisiones, cargos, pagos
        );
    }

    @Transactional(readOnly = true)
    public List<BiciReemplazoDto> obtenerReemplazosDisponibles(String folio, Long idTipoBicicleta) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));
        return repo.listarReemplazosDisponibles(
                r.idReserva(), idTipoBicicleta, r.idSucursalRecogida(),
                r.inicioProgramado(), r.finProgramado()
        );
    }

    @Transactional
    public DetalleReservaMostradorResponse reemplazarBicicleta(UserPrincipal empleado, String folio,
                                                                 ReemplazarBicicletaRequest req) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));
        if (!"CONFIRMADA".equals(r.estado())) {
            throw ApiException.reglaNegocio("Solo se pueden reemplazar bicicletas antes de entregar la reserva.");
        }

        dbContext.fijarUsuario(empleado.idUsuario(), "Reemplazo de unidad con falla previa a entrega en " + folio);
        repo.reemplazarBicicletaEnDetalle(req.idDetalleReserva(), r.idReserva(), req.idBicicletaNueva());
        return obtenerDetalleReserva(folio);
    }

    @Transactional
    public DetalleReservaMostradorResponse registrarRevision(UserPrincipal empleado, String folio,
                                                             RegistrarRevisionRequest req) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));

        boolean hayFalla = req.puntos().stream().anyMatch(p -> "FALLA".equals(p.resultado()));
        boolean hayAjuste = req.puntos().stream().anyMatch(p -> "REQUIERE_AJUSTE".equals(p.resultado()));
        String resultadoGeneral = hayFalla ? "CON_FALLAS" : (hayAjuste ? "CON_AJUSTES" : "CORRECTA");

        dbContext.fijarUsuario(empleado.idUsuario());
        Long idRevision = repo.insertarRevision(
                req.idBicicleta(), empleado.idUsuario(), r.idReserva(),
                req.tipoRevision(), req.observaciones(), resultadoGeneral
        );

        // Si algún punto tiene FALLA, el trigger trg_detalle_rev_falla enviará la bicicleta a mantenimiento (RN-14)
        for (PuntoChecklistInput p : req.puntos()) {
            repo.insertarDetalleRevision(idRevision, p.idPuntoInspeccion(), p.resultado(), p.comentario());
        }

        return obtenerDetalleReserva(folio);
    }

    @Transactional
    public DetalleReservaMostradorResponse registrarEntrega(UserPrincipal empleado, String folio,
                                                            RegistrarEntregaRequest req) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));

        if ("TARJETA".equals(req.metodoSaldo())
                && (req.ultimos4Saldo() == null || req.ultimos4Saldo().length() != 4)) {
            throw ApiException.reglaNegocio("Ingresa los últimos 4 dígitos de la tarjeta para el pago del saldo.");
        }
        if ("TARJETA".equals(req.metodoDeposito())
                && (req.ultimos4Deposito() == null || req.ultimos4Deposito().length() != 4)) {
            throw ApiException.reglaNegocio("Ingresa los últimos 4 dígitos de la tarjeta para el depósito.");
        }

        dbContext.fijarUsuario(empleado.idUsuario());
        repo.llamarSpRegistrarEntrega(
                r.idReserva(),
                empleado.idUsuario(),
                req.metodoSaldo(),
                req.metodoDeposito(),
                req.ultimos4Saldo(),
                req.ultimos4Deposito()
        );

        return obtenerDetalleReserva(folio);
    }

    @Transactional
    public DetalleReservaMostradorResponse registrarCargoDano(UserPrincipal empleado, String folio,
                                                              RegistrarCargoDanoRequest req) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));

        if (!"EN_CURSO".equals(r.estado())) {
            throw ApiException.reglaNegocio("Los cargos por daño solo pueden registrarse sobre reservas EN_CURSO antes del cierre.");
        }

        dbContext.fijarUsuario(empleado.idUsuario());
        repo.llamarSpRegistrarCargoDano(
                req.idDetalleReserva(),
                req.idDetalleRevision(),
                req.descripcion(),
                req.monto()
        );

        return obtenerDetalleReserva(folio);
    }

    @Transactional
    public LiquidacionDevolucionResponse registrarDevolucion(UserPrincipal empleado, String folio,
                                                               RegistrarDevolucionRequest req) {
        var r = repo.buscarReservaPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));

        dbContext.fijarUsuario(empleado.idUsuario());
        repo.llamarSpRegistrarDevolucion(
                r.idReserva(),
                req.idSucursalDevolucionReal(),
                empleado.idUsuario(),
                req.metodoLiquidacion(),
                req.devolucionReal()
        );

        // Recalcular resumen final tras ejecutar sp_registrar_devolucion
        var detalleFinal = obtenerDetalleReserva(folio);
        long minutosRetraso = Math.max(0L, Duration.between(r.finProgramado(), req.devolucionReal()).toMinutes());

        BigDecimal cargosRetraso = detalleFinal.cargos().stream()
                .filter(c -> "RETRASO".equalsIgnoreCase(c.tipo()))
                .map(CargoMostradorDto::monto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal cargosDano = detalleFinal.cargos().stream()
                .filter(c -> "DANO".equalsIgnoreCase(c.tipo()))
                .map(CargoMostradorDto::monto)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalCargos = cargosRetraso.add(cargosDano);
        BigDecimal deposito = detalleFinal.depositoTotal();
        BigDecimal depositoDevuelto = deposito.subtract(totalCargos).max(BigDecimal.ZERO);
        BigDecimal saldoPorCobrar = totalCargos.subtract(deposito).max(BigDecimal.ZERO);

        return new LiquidacionDevolucionResponse(
                detalleFinal.folio(),
                detalleFinal.estado(),
                detalleFinal.finProgramado(),
                req.devolucionReal(),
                minutosRetraso,
                deposito,
                cargosRetraso,
                cargosDano,
                totalCargos,
                depositoDevuelto,
                saldoPorCobrar
        );
    }
}