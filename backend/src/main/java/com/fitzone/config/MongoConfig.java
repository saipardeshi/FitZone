package com.fitzone.config;

import java.time.LocalDate;
import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.data.convert.ReadingConverter;
import org.springframework.data.convert.WritingConverter;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions;
import org.springframework.data.mongodb.core.convert.MongoCustomConversions.BigDecimalRepresentation;

/**
 * How Java types are stored in MongoDB.
 *
 * <ul>
 *   <li>{@link LocalDate} is stored as an ISO string ("2026-12-15"). Everything in FitZone is linked by
 *       calendar date; strings avoid time-zone shifts (a LocalDate saved as a BSON Date depends on the
 *       server's zone), sort correctly, and support range queries with $gte / $lte.</li>
 *   <li>BigDecimal (rupee amounts) is stored as Decimal128, so amounts stay exact and can be summed.</li>
 * </ul>
 * (This bean replaces Spring Boot's default, so the BigDecimal setting lives here, not in properties.)
 */
@Configuration
public class MongoConfig {

    @Bean
    public MongoCustomConversions mongoCustomConversions() {
        return MongoCustomConversions.create(config -> config
            .registerConverters(List.of(new LocalDateToString(), new StringToLocalDate()))
            .bigDecimal(BigDecimalRepresentation.DECIMAL128));
    }

    @WritingConverter
    static class LocalDateToString implements Converter<LocalDate, String> {
        @Override
        public String convert(LocalDate source) {
            return source.toString();
        }
    }

    @ReadingConverter
    static class StringToLocalDate implements Converter<String, LocalDate> {
        @Override
        public LocalDate convert(String source) {
            return LocalDate.parse(source);
        }
    }
}
