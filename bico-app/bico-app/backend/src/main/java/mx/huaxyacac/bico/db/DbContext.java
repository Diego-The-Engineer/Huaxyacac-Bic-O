package mx.huaxyacac.bico.db;

import java.sql.Types;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DbContext {

    private final JdbcTemplate jdbc;

    public DbContext(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void fijarUsuario(Long idUsuario) {
        fijarUsuario(idUsuario, null);
    }

    public void fijarUsuario(Long idUsuario, String motivo) {
        jdbc.update(
                "CALL pkg_contexto.set_contexto(?, ?)",
                new Object[]{idUsuario, motivo},
                new int[]{Types.NUMERIC, Types.VARCHAR}
        );
    }

    public void limpiar() {
        jdbc.update("CALL pkg_contexto.limpiar()");
    }
}