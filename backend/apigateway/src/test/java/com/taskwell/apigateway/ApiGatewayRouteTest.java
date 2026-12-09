package com.taskwell.apigateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@SpringBootTest
class ApiGatewayRouteTest {

  private static final Duration TIMEOUT = Duration.ofSeconds(5);

  @Autowired private RouteLocator routeLocator;

  @Test
  void websocketPathMatchesWebsocketRouteFirst() {
    Route route = firstMatchingRoute("/api/notifications/ws");

    assertThat(route.getId()).isEqualTo("websocket-service-route");
  }

  @Test
  void otherNotificationPathsMatchNotificationRoute() {
    Route route = firstMatchingRoute("/api/notifications/foo");

    assertThat(route.getId()).isEqualTo("notification-service-route");
    assertThat(route.getUri().toString()).isEqualTo("http://localhost:8084");
  }

  @Test
  void websocketRouteTargetsWebsocketServiceAndRewritesPath() {
    Route route = firstMatchingRoute("/api/notifications/ws");
    MockServerWebExchange exchange = exchangeFor("/api/notifications/ws");

    ServerWebExchange rewritten = applyFilters(route, exchange);

    assertThat(route.getUri().toString()).isEqualTo("ws://localhost:8085");
    assertThat(rewritten.getRequest().getURI().getRawPath()).isEqualTo("/notifications");
  }

  @Test
  void websocketRouteIsOrderedBeforeNotificationRoute() {
    List<String> routeIds = routes().stream().map(Route::getId).toList();

    assertThat(routeIds).contains("websocket-service-route", "notification-service-route");
    assertThat(routeIds.indexOf("websocket-service-route"))
        .isLessThan(routeIds.indexOf("notification-service-route"));
  }

  private List<Route> routes() {
    List<Route> routes = routeLocator.getRoutes().collectList().block(TIMEOUT);
    assertThat(routes).isNotNull();
    return routes;
  }

  private MockServerWebExchange exchangeFor(String path) {
    return MockServerWebExchange.from(MockServerHttpRequest.get(path).build());
  }

  private Route firstMatchingRoute(String path) {
    for (Route route : routes()) {
      Boolean matches = Mono.from(route.getPredicate().apply(exchangeFor(path))).block(TIMEOUT);
      if (Boolean.TRUE.equals(matches)) {
        return route;
      }
    }
    throw new AssertionError("No route matches " + path);
  }

  private ServerWebExchange applyFilters(Route route, ServerWebExchange exchange) {
    AtomicReference<ServerWebExchange> captured = new AtomicReference<>(exchange);
    GatewayFilterChain chain =
        ex -> {
          captured.set(ex);
          return Mono.empty();
        };
    List<GatewayFilter> filters = route.getFilters();
    for (int i = filters.size() - 1; i >= 0; i--) {
      GatewayFilter filter = filters.get(i);
      GatewayFilterChain next = chain;
      chain = ex -> filter.filter(ex, next);
    }
    chain.filter(exchange).block(TIMEOUT);
    return captured.get();
  }
}
