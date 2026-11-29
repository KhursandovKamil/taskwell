package com.taskwell.apigateway;

import java.net.URI;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.cloud.gateway.filter.FilterDefinition;
import org.springframework.cloud.gateway.handler.predicate.PredicateDefinition;
import org.springframework.cloud.gateway.route.RouteDefinition;
import org.springframework.cloud.gateway.route.RouteDefinitionLocator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;
import reactor.core.publisher.Flux;

/**
 * Gateway configuration.
 * Routes /api/tasks to the task-service and configures CORS at the gateway
 * level only (allowing http://localhost:3000).
 */
@Configuration
public class GatewayConfig {

    @Bean
    public RouteDefinitionLocator taskRouteLocator() {
        return () -> Flux.just(taskServiceRouteDefinition());
    }

    private RouteDefinition taskServiceRouteDefinition() {
        RouteDefinition definition = new RouteDefinition();
        definition.setId("task-service-route");
        definition.setUri(URI.create("http://task-service:8081/api/tasks"));

        PredicateDefinition predicate = new PredicateDefinition();
        predicate.setName("Path");
        Map<String, String> predicateArgs = new LinkedHashMap<>();
        predicateArgs.put("pattern", "/api/tasks/**");
        predicate.setArgs(predicateArgs);

        FilterDefinition filter = new FilterDefinition();
        filter.setName("StripPrefix");
        Map<String, String> filterArgs = new LinkedHashMap<>();
        filterArgs.put("_genkey_0", "1");
        filter.setArgs(filterArgs);

        definition.setPredicates(List.of(predicate));
        definition.setFilters(List.of(filter));
        return definition;
    }

    @Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:3000"));
        config.setAllowedMethods(Arrays.asList(
                HttpMethod.GET.name(),
                HttpMethod.POST.name(),
                HttpMethod.PUT.name(),
                HttpMethod.DELETE.name(),
                HttpMethod.OPTIONS.name()
        ));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }
}
