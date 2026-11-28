package mx.huaxyacac.bico.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@Profile("dev")
public class DevPasswordSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevPasswordSeeder.class);

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final AppProperties props;

    public DevPasswordSeeder(JdbcTemplate jdbc, PasswordEncoder encoder, AppProperties props) {
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.props = props;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!props.dev().resetPasswords()) {
            return;
        }
        String hash = encoder.encode(props.dev().demoPassword());
        int n = jdbc.update("UPDATE usuario SET password_hash = ? WHERE password_hash NOT LIKE '$2%'", hash);
        log.warn("[DEV] Contraseña demo asignada a {} usuarios sin hash bcrypt.", n);
    }
}
