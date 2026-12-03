import org.apache.kafka.clients.producer.*;
import java.util.Map;

public class Send {
    public static void main(String[] a) throws Exception {
        var s = "org.apache.kafka.common.serialization.StringSerializer";

        try (var p = new KafkaProducer<String, String>(Map.of(
                "bootstrap.servers", "localhost:9092",
                "key.serializer", s,
                "value.serializer", s))) {
            System.out.println(p.send(new ProducerRecord<>("my-topic", "hello")).get());
        }
    }
}
