package com.example.calendar.booking

import org.springframework.data.annotation.Id
import org.springframework.data.relational.core.mapping.Table
import org.springframework.data.repository.ListCrudRepository
import java.time.Instant

@Table("booking")
data class BookingRecord(
    @Id val id: Long? = null,
    val meetingTypeId: Long,
    val guestName: String,
    val guestEmail: String,
    val startAt: Instant,
    val endAt: Instant,
)

interface BookingRepository : ListCrudRepository<BookingRecord, Long>
