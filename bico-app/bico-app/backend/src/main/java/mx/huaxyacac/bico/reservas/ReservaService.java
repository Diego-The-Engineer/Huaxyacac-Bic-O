package mx.huaxyacac.bico.reservas;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import mx.huaxyacac.bico.auth.ClienteRepository;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.db.DbContext;
import mx.huaxyacac.bico.reservas.ReservaDtos.AnticipoRequest;
import mx.huaxyacac.bico.reservas.ReservaDtos.CancelacionResponse;
import mx.huaxyacac.bico.reservas.ReservaDtos.ComprobanteAnticipoDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.CotizacionDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.CrearReservaRequest;
import mx.huaxyacac.bico.reservas.ReservaDtos.ReservaDetalleDto;
import mx.huaxyacac.bico.reservas.ReservaDtos.ReservaResumenDto;
import mx.huaxyacac.bico.security.UserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReservaService {

    private static final BigDecimal PORCENTAJE_ANTICIPO = new BigDecimal("0.30"); // RN-08

    private final ReservaRepository repo;
    private final ClienteRepository clientes;
    private final DbContext dbContext;

    public ReservaService(ReservaRepository repo, ClienteRepository clientes, DbContext dbContext) {
        this.repo = repo;
        this.clientes = clientes;
        this.dbContext = dbContext;
    }

    @Transactional(readOnly = true)
    public CotizacionDto cotizar(Long idTipo, LocalDateTime inicio, LocalDateTime fin, int cantidad) {
        if (cantidad < 1 || cantidad > 5) {
            throw ApiException.reglaNegocio("Una reserva incluye de 1 a 5 bicicletas.");
        }
        var tarifa = repo.tarifaVigente(idTipo, inicio)
                .orElseThrow(() -> ApiException.noEncontrado("No hay una tarifa vigente para ese tipo de bicicleta."));
        BigDecimal subtotal = repo.costo(idTipo, inicio, fin);
        var temporada = repo.temporada(inicio);

        BigDecimal total = subtotal.multiply(BigDecimal.valueOf(cantidad));
        BigDecimal anticipo = total.multiply(PORCENTAJE_ANTICIPO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal depositoTotal = tarifa.deposito().multiply(BigDecimal.valueOf(cantidad));

        return new CotizacionDto(idTipo, tarifa.tipo(), cantidad, Duration.between(inicio, fin).toMinutes(),
                tarifa.precioHora(), tarifa.precioDia(),
                temporada.map(ReservaRepository.TemporadaRow::nombre).orElse(null),
                temporada.map(ReservaRepository.TemporadaRow::porcentaje).orElse(BigDecimal.ZERO),
                subtotal, total, anticipo, tarifa.deposito(), depositoTotal);
    }

    @Transactional
    public ReservaRepository.ReservaCreada crear(UserPrincipal usuario, CrearReservaRequest req) {
        Long idCliente = obtenerIdCliente(usuario);
        dbContext.fijarUsuario(usuario.idUsuario());
        String csv = req.bicicletas().stream().map(String::valueOf).collect(Collectors.joining(","));
        return repo.crearReserva(idCliente, req.idSucursalRecogida(), req.idSucursalDevolucion(),
                req.inicio(), req.fin(), csv);
    }

    @Transactional
    public ComprobanteAnticipoDto registrarAnticipo(UserPrincipal usuario, String folio, AnticipoRequest req) {
        var reserva = obtenerReservaDeCliente(usuario, folio);
        String metodo = req.metodo().trim().toUpperCase();
        String ultimos4 = req.ultimos4() != null ? req.ultimos4().trim() : null;

        if ("TARJETA".equals(metodo) && (ultimos4 == null || !ultimos4.matches("\\d{4}"))) {
            throw ApiException.reglaNegocio("Para pago con tarjeta indica los últimos 4 dígitos.");
        }

        String referencia = "SIM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        dbContext.fijarUsuario(usuario.idUsuario());
        repo.registrarAnticipo(reserva.idReserva(), metodo, ultimos4, referencia, usuario.idUsuario());

        var saldo = repo.obtenerSaldo(reserva.idReserva());
        return new ComprobanteAnticipoDto(
                reserva.folio(),
                metodo,
                referencia,
                saldo.total(),
                saldo.pagado(),
                saldo.saldo()
        );
    }

    @Transactional(readOnly = true)
    public List<ReservaResumenDto> misReservas(UserPrincipal usuario) {
        Long idCliente = obtenerIdCliente(usuario);
        return repo.listarPorCliente(idCliente);
    }

    @Transactional(readOnly = true)
    public ReservaDetalleDto detalle(UserPrincipal usuario, String folio) {
        var reserva = obtenerReservaDeCliente(usuario, folio);
        var resumen = repo.buscarResumenPorId(reserva.idReserva())
                .orElseThrow(() -> ApiException.noEncontrado("Reserva no encontrada."));
        var bicicletas = repo.listarBicicletas(reserva.idReserva());
        var pagos = repo.listarPagos(reserva.idReserva());
        return new ReservaDetalleDto(resumen, bicicletas, pagos);
    }

    @Transactional
    public CancelacionResponse cancelar(UserPrincipal usuario, String folio) {
        var reserva = obtenerReservaDeCliente(usuario, folio);
        dbContext.fijarUsuario(usuario.idUsuario());
        return repo.cancelarReserva(reserva.idReserva(), reserva.folio(), usuario.idUsuario());
    }

    private Long obtenerIdCliente(UserPrincipal usuario) {
        return clientes.idPorUsuario(usuario.idUsuario())
                .orElseThrow(() -> ApiException.prohibido("Tu cuenta no tiene perfil de cliente."));
    }

    private ReservaRepository.ReservaPropietarioRow obtenerReservaDeCliente(UserPrincipal usuario, String folio) {
        Long idCliente = obtenerIdCliente(usuario);
        var reserva = repo.buscarPorFolio(folio)
                .orElseThrow(() -> ApiException.noEncontrado("No existe una reserva con folio " + folio + "."));
        if (!reserva.idCliente().equals(idCliente)) {
            throw ApiException.prohibido("No tienes permiso para consultar o modificar esta reserva.");
        }
        return reserva;
    }
}