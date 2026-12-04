package com.taskwell.common.kafka;

import org.apache.kafka.common.header.Headers;
import org.springframework.kafka.support.serializer.JacksonJsonDeserializer;

public class EmptyAwareJsonDeserializer<T> extends JacksonJsonDeserializer<T> {

    @Override
    public T deserialize(String topic, byte[] data) {
        return (data == null || data.length == 0) ? null : super.deserialize(topic, data);
    }

    @Override
    public T deserialize(String topic, Headers headers, byte[] data) {
        return (data == null || data.length == 0) ? null : super.deserialize(topic, headers, data);
    }
}
