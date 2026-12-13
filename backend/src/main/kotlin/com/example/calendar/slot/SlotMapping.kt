package com.example.calendar.slot

import com.example.calendar.model.AvailableSlot
import java.time.OffsetDateTime
import java.time.ZoneOffset

internal fun TimeSlot.toApi() =
    AvailableSlot(
        startTime = OffsetDateTime.ofInstant(start, ZoneOffset.UTC),
        endTime = OffsetDateTime.ofInstant(end, ZoneOffset.UTC),
    )
