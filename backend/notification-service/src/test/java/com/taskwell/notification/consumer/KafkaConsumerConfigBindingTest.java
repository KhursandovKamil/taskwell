package com.taskwell.notification.consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.HashMap;
import java.util.Map;
import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.YamlPropertiesFactoryBean;
import org.springframework.boot.context.properties.bind.BindException;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.MapConfigurationPropertySource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.kafka.support.serializer.ErrorHandlingDeserializer;

/**
 * Regression test for the Kafka consumer deserializer configuration in
 * {@code src/main/resources/application.yaml}.
 *
 * <p>Binding {@code spring.kafka.consumer.key-deserializer} and {@code
 * spring.kafka.consumer.value-deserializer} converts the configured class name to a
 * {@link Class}. If the wrong package (e.g.
 * {@code org.springframework.kafka.common.serialization.ErrorHandlingDeserializer}) is
 * restored, binding fails with a {@code ClassNotFoundException}, which is exactly the
 * startup failure this test guards against.
 */
class KafkaConsumerConfigBindingTest {

    @Test
    void keyAndValueDeserializerBindToErrorHandlingDeserializer() {
        Map<String, Object> properties = loadMainApplicationYaml();
        Binder binder = new Binder(new MapConfigurationPropertySource(properties));

        Class<?> keyDeserializer =
                binder.bind("spring.kafka.consumer.key-deserializer", Bindable.of(Class.class))
                        .get();
        Class<?> valueDeserializer =
                binder.bind("spring.kafka.consumer.value-deserializer", Bindable.of(Class.class))
                        .get();

        assertThat(keyDeserializer).isEqualTo(ErrorHandlingDeserializer.class);
        assertThat(valueDeserializer).isEqualTo(ErrorHandlingDeserializer.class);
    }

    @Test
    void wrongDeserializerPackageFailsToBind() {
        Map<String, Object> properties =
                Map.of(
                        "spring.kafka.consumer.key-deserializer",
                        "org.springframework.kafka.common.serialization.ErrorHandlingDeserializer");
        Binder binder = new Binder(new MapConfigurationPropertySource(properties));

        assertThatThrownBy(
                        () ->
                                binder.bind(
                                                "spring.kafka.consumer.key-deserializer",
                                                Bindable.of(Class.class))
                                        .get())
                .isInstanceOf(BindException.class);
    }

    private Map<String, Object> loadMainApplicationYaml() {
        YamlPropertiesFactoryBean factory = new YamlPropertiesFactoryBean();
        factory.setResources(new FileSystemResource("src/main/resources/application.yaml"));
        Properties properties = factory.getObject();
        Map<String, Object> map = new HashMap<>();
        properties.forEach((key, value) -> map.put(String.valueOf(key), value));
        return map;
    }
}
