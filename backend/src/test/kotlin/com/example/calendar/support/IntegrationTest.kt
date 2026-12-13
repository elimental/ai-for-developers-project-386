package com.example.calendar.support

import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.testcontainers.service.connection.ServiceConnection
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Import
import org.springframework.context.annotation.Primary
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.web.servlet.MockMvc
import org.testcontainers.postgresql.PostgreSQLContainer
import java.time.Clock

@TestConfiguration(proxyBeanMethods = false)
class TestInfrastructure {
    @Bean
    @ServiceConnection
    fun postgres(): PostgreSQLContainer = PostgreSQLContainer("postgres:17")

    @Bean
    fun mutableClock(): MutableClock = MutableClock()

    @Bean
    @Primary
    fun testClock(mutableClock: MutableClock): Clock = mutableClock
}

/** Базовый класс интеграционных тестов: настоящая PostgreSQL, управляемые часы, чистые таблицы. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestInfrastructure::class)
abstract class IntegrationTest {
    @Autowired
    protected lateinit var mockMvc: MockMvc

    @Autowired
    protected lateinit var jdbc: JdbcTemplate

    @Autowired
    protected lateinit var clock: MutableClock

    @BeforeEach
    fun cleanDatabase() {
        jdbc.execute("TRUNCATE booking, meeting_type RESTART IDENTITY CASCADE")
    }
}
