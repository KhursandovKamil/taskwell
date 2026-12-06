package com.taskwell.authservice.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

  @Bean
  public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    http.csrf(csrf -> csrf.disable())
        .authorizeHttpRequests(auth ->
            auth.requestMatchers(
                    "/actuator/**",
                    "/auth/signup",
                    "/auth/forgot-password",
                    "/auth/login",
                    "/auth/refresh",
                    "/auth/logout",
                    "/auth/verify-email",
                    "/auth/reset-password")
                .permitAll()
                .requestMatchers("/auth/register-user")
                .authenticated()
                .anyRequest()
                .authenticated())
        .oauth2ResourceServer(oauth2 -> oauth2.jwt(Customizer.withDefaults()));
    return http.build();
  }

  @Bean
  public PasswordEncoder passwordEncoder(
      @Value("${auth.password.argon2.salt-length:16}") int saltLength,
      @Value("${auth.password.argon2.hash-length:32}") int hashLength,
      @Value("${auth.password.argon2.parallelism:1}") int parallelism,
      @Value("${auth.password.argon2.memory:65536}") int memory,
      @Value("${auth.password.argon2.iterations:3}") int iterations) {
    return new Argon2PasswordEncoder(saltLength, hashLength, parallelism, memory, iterations);
  }
}
