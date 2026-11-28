package mx.huaxyacac.bico.common;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    public ApiException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus status() { return status; }
    public String code() { return code; }

    public static ApiException noAutenticado(String msg) { return new ApiException(HttpStatus.UNAUTHORIZED, "NO_AUTENTICADO", msg); }
    public static ApiException prohibido(String msg) { return new ApiException(HttpStatus.FORBIDDEN, "PROHIBIDO", msg); }
    public static ApiException noEncontrado(String msg) { return new ApiException(HttpStatus.NOT_FOUND, "NO_ENCONTRADO", msg); }
    public static ApiException reglaNegocio(String msg) { return new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "REGLA_NEGOCIO", msg); }

    public static ApiException pendiente(String ticket, String queFalta) {
        return new ApiException(HttpStatus.NOT_IMPLEMENTED, "PENDIENTE_" + ticket,
                "Pendiente de implementar (" + ticket + "): " + queFalta);
    }
}
