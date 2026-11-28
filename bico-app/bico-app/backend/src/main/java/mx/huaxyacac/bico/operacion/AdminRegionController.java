package mx.huaxyacac.bico.operacion;

import java.util.List;
import mx.huaxyacac.bico.operacion.AdminRegionRepository.RegionRow;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/admin/regiones")
public class AdminRegionController {

    public record RegionBody(String nombre) {}

    private final AdminRegionRepository repo;

    public AdminRegionController(AdminRegionRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<RegionRow> listar() {
        return repo.listar();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void crear(@RequestBody RegionBody body) {
        repo.crear(body != null ? body.nombre() : null);
    }

    @PutMapping("/{id}")
    public void actualizar(@PathVariable Long id, @RequestBody RegionBody body) {
        repo.actualizar(id, body != null ? body.nombre() : null);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        repo.eliminar(id);
    }
}