package mx.huaxyacac.bico.reservas;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import mx.huaxyacac.bico.common.ApiException;
import mx.huaxyacac.bico.reservas.DisponibilidadRepository.BicicletaDisponibleDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DisponibilidadService {

    private final DisponibilidadRepository repo;

    public DisponibilidadService(DisponibilidadRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<BicicletaDisponibleDto> consultar(Long idTipo,
                                                  Long idSucursal,
                                                  LocalDateTime inicio,
                                                  LocalDateTime fin) {
        if (!fin.isAfter(inicio)) {
            throw ApiException.reglaNegocio("La fecha y hora de devolución debe ser posterior a la de recogida.");
        }
        if (Duration.between(inicio, fin).toMinutes() < 60) {
            throw ApiException.reglaNegocio("La duración mínima de una renta es de 1 hora (RN-04).");
        }
        return repo.buscarDisponibles(idTipo, idSucursal, inicio, fin);
    }
}