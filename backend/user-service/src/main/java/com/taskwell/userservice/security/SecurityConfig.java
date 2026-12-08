package com.taskwell.userservice.security;

import java.util.Collection;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

  @Bean
  public NimbusJwtDecoder nimbusJwtDecoder(
      @Value("${auth.jwt.public-key-location:file:/etc/taskwell/user-service/jwt-public.pem}")
          Resource publicKeyLocation) {
    try {
      return NimbusJwtDecoder.withPublicKey(JwtConfig.loadPublicKey(publicKeyLocation)).build();
    } catch (Exception e) {
      throw new IllegalArgumentException(
          "Unable to load JWT public key from " + publicKeyLocation, e);
    }
  }

  @Bean
  public SecurityFilterChain filterChain(
      HttpSecurity http, JwtAuthenticationFilter jwtAuthFilter, JwtDecoder jwtDecoder)
      throws Exception {
    http.csrf(csrf -> csrf.disable())
        .addFilterBefore(jwtAuthFilter, BearerTokenAuthenticationFilter.class)
        .authorizeHttpRequests(
            auth -> auth.requestMatchers("/actuator/**").permitAll().anyRequest().authenticated())
        .oauth2ResourceServer(oauth2 ->
            oauth2.jwt(jwt ->
                jwt.decoder(jwtDecoder).jwtAuthenticationConverter(jwtAuthenticationConverter())));
    return http.build();
  }

  @Bean
  public JwtAuthenticationConverter jwtAuthenticationConverter() {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(jwt -> roleToAuthorities(jwt));
    return converter;
  }

  private static Collection<GrantedAuthority> roleToAuthorities(Jwt jwt) {
    Object role = jwt.getClaims().get("role");
    if (role == null) {
      return List.of();
    }
    return List.<GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_" + role.toString()));
  }
}
