package com.taskwell.apigateway;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.cloud.gateway.route.RouteLocator;

@SpringBootTest
class ApiGatewayRouteTest {

    @Autowired private RouteLocator routeLocator;

    @Test
    void contextLoads() {}

    @Test
    void websocketRouteForwardsToWebsocketServiceOnPort8083() {
        Route route = routeById("websocket-service-route");

        assertThat(route).isNotNull();
        assertThat(route.getUri().toString()).isEqualTo("ws://localhost:8083");
    }

    @Test
    void websocketRouteIsOrderedBeforeNotificationCatchAllRoute() {
        List<String> routeIds = routeLocator.getRoutes().map(Route::getId).collectList().block();

        assertThat(routeIds)
                .containsExactly(
                        "task-service-route",
                        "websocket-service-route",
                        "notification-service-route");
    }

    @Test
    void websocketRoutePredicateMatchesApiNotificationsWs() {
        Route route = routeById("websocket-service-route");

        assertThat(route).isNotNull();
        assertThat(route.getPredicate().toString()).contains("/api/notifications/ws");
    }

    private Route routeById(String id) {
        return routeLocator.getRoutes().filter(route -> route.getId().equals(id)).next().block();
    }
}
