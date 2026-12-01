plugins {
    java
    id("org.springframework.boot") version "4.2.0"
}

group = "ar.com.claro"
version = "0.1.0"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation("org.springframework.boot:spring-boot-starter-web:4.2.0")
    testImplementation("org.springframework.boot:spring-boot-starter-test:4.2.0")
}

tasks.withType<Test>().configureEach {
    useJUnitPlatform()
}
