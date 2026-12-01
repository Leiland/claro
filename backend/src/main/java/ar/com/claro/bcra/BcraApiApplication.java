package ar.com.claro.bcra;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = "ar.com.claro")
public class BcraApiApplication {
    public static void main(String[] args) {
        SpringApplication.run(BcraApiApplication.class, args);
    }
}
