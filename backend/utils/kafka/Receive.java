import org.apache.kafka.clients.consumer.*;
import java.time.Duration;
import java.util.*;

public class Receive {
    public static void main(String[] a) {
        var d = "org.apache.kafka.common.serialization.StringDeserializer";

        try (var c = new KafkaConsumer<String, String>(
                Map.of(
                        "bootstrap.servers", "localhost:9092",
                        "group.id", UUID.randomUUID().toString(),
                        "auto.offset.reset", "earliest",
                        "key.deserializer", d,
                        "value.deserializer", d
                )
        )) {
            c.subscribe(List.of("my-topic"));

            while (true) {
                c.poll(
                        Duration.ofSeconds(1)
                )
                        .forEach(r -> System.out.println(r.value()));
            }
        }
    }
}
