package mx.huaxyacac.bico.security;

public final class Roles {
    private Roles() {}

    public static String normalizar(String rolBd) {
        String r = rolBd == null ? "" : rolBd.trim().toUpperCase();
        return r.startsWith("ADMIN") ? "ADMINISTRADOR" : r;
    }
}
