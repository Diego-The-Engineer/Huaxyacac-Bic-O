package mx.huaxyacac.bico.catalogo;

import java.util.List;
import mx.huaxyacac.bico.catalogo.CatalogoRepository.SucursalDto;
import mx.huaxyacac.bico.catalogo.CatalogoRepository.TemporadaDto;
import mx.huaxyacac.bico.catalogo.CatalogoRepository.TipoDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/catalogo")
public class CatalogoController {

    private final CatalogoRepository repo;

    public CatalogoController(CatalogoRepository repo) {
        this.repo = repo;
    }

    @GetMapping("/tipos")
    public List<TipoDto> tipos() { return repo.tipos(); }

    @GetMapping("/sucursales")
    public List<SucursalDto> sucursales() { return repo.sucursales(); }

    @GetMapping("/temporadas")
    public List<TemporadaDto> temporadas() { return repo.temporadasVigentesOProximas(); }
    @GetMapping("/paises")
    public List<CatalogoRepository.PaisRow> paises() {
        return repo.listarPaises();
    }

    @GetMapping("/identificaciones")
    public List<CatalogoRepository.TipoIdentificacionRow> identificaciones() {
        return repo.listarTiposIdentificacion();
    }
}
