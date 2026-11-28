package mx.huaxyacac.bico.common;

import java.time.Instant;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiError> api(ApiException e) {
        return build(e.status(), e.getMessage(), e.code());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> validacion(MethodArgumentNotValidException e) {
        String msg = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + ": " + f.getDefaultMessage())
                .collect(Collectors.joining("; "));
        return build(HttpStatus.BAD_REQUEST, msg, "VALIDACION");
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    public ResponseEntity<ApiError> peticionInvalida(Exception e) {
        return build(HttpStatus.BAD_REQUEST, "Petición inválida: revisa los datos enviados.", "PETICION_INVALIDA");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> denegado(AccessDeniedException e) {
        return build(HttpStatus.FORBIDDEN, "No tienes permiso para esta acción.", "PROHIBIDO");
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ApiError> baseDeDatos(DataAccessException e) {
        var sql = OracleErrors.buscarSql(e);
        if (sql.isPresent()) {
            int c = sql.get().getErrorCode();
            if (c >= 20000 && c <= 20999) {
                return build(HttpStatus.UNPROCESSABLE_ENTITY, OracleErrors.mensajeLimpio(sql.get()), "ORA-" + c);
            }
            if (c == 1) {
                return build(HttpStatus.CONFLICT, "Ya existe un registro con esos datos.", "ORA-00001");
            }
            if (c == 2290) {
                System.err.println(">>> ERROR ORACLE: " + e.getMostSpecificCause().getMessage());
                return build(HttpStatus.UNPROCESSABLE_ENTITY, "Algún dato no cumple las restricciones del sistema.", "ORA-02290");
            }
            if (c == 2291 || c == 2292) {
                return build(HttpStatus.CONFLICT, "La operación viola la integridad de los datos relacionados.", "ORA-0" + c);
            }
        }
        log.error("Error de base de datos", e);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Ocurrió un error interno. Intenta de nuevo.", "ERROR_BD");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> inesperado(Exception e) {
        log.error("Error no controlado", e);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Ocurrió un error interno. Intenta de nuevo.", "ERROR");
    }

    private static ResponseEntity<ApiError> build(HttpStatus status, String message, String code) {
        return ResponseEntity.status(status).body(new ApiError(status.value(), message, code, Instant.now()));
    }
}
