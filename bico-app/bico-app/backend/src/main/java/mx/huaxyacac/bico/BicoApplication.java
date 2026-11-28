package mx.huaxyacac.bico;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class BicoApplication {
    public static void main(String[] args) {
        SpringApplication.run(BicoApplication.class, args);
    }
}

