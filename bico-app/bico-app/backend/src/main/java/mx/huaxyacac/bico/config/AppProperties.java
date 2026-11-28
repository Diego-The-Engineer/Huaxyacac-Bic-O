package mx.huaxyacac.bico.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;


@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Cors cors, Dev dev) {
    public record Jwt(String secret, long expirationMinutes) {}
    public record Cors(List<String> allowedOrigins) {}
    public record Dev(boolean resetPasswords, String demoPassword) {}
}
