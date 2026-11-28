package mx.huaxyacac.bico.common;

import java.sql.SQLException;
import java.util.Optional;

public final class OracleErrors {
    private OracleErrors() {}

    public static Optional<SQLException> buscarSql(Throwable t) {
        while (t != null) {
            if (t instanceof SQLException s) {
                return Optional.of(s);
            }
            t = t.getCause();
        }
        return Optional.empty();
    }


    public static String mensajeLimpio(SQLException e) {
        String m = e.getMessage() == null ? "" : e.getMessage();
        int salto = m.indexOf('\n');
        String primera = salto > 0 ? m.substring(0, salto) : m;
        return primera.replaceFirst("^ORA-\\d{5}:\\s*", "").trim();
    }
}
