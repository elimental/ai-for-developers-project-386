package com.example.calendar.booking

import com.example.calendar.api.BookingsApi
import com.example.calendar.model.Booking
import com.example.calendar.model.CreateBookingRequest
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.RestController
import java.time.OffsetDateTime
import java.time.ZoneOffset

@RestController
class BookingsController(
    private val service: BookingService,
) : BookingsApi {
    override fun bookingsCreate(createBookingRequest: CreateBookingRequest): ResponseEntity<Booking> =
        ResponseEntity.status(HttpStatus.CREATED).body(service.create(createBookingRequest).toApi())
}

internal fun BookingWithType.toApi() =
    Booking(
        id = requireNotNull(booking.id),
        meetingTypeId = booking.meetingTypeId,
        meetingTypeName = meetingType.name,
        guestName = booking.guestName,
        guestEmail = booking.guestEmail,
        startTime = OffsetDateTime.ofInstant(booking.startAt, ZoneOffset.UTC),
        endTime = OffsetDateTime.ofInstant(booking.endAt, ZoneOffset.UTC),
    )
