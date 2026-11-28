package mx.huaxyacac.bico.common;

import java.time.Instant;


public record ApiError(int status, String message, String code, Instant timestamp) {}
