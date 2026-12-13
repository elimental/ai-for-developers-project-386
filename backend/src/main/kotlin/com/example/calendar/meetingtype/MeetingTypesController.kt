package com.example.calendar.meetingtype

import com.example.calendar.api.MeetingTypesApi
import com.example.calendar.model.MeetingType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.RestController

@RestController
class MeetingTypesController(
    private val repository: MeetingTypeRepository,
) : MeetingTypesApi {
    override fun meetingTypesList(): ResponseEntity<List<MeetingType>> =
        ResponseEntity.ok(repository.findAll().map { it.toApi() })
}

internal fun MeetingTypeRecord.toApi() =
    MeetingType(
        id = requireNotNull(id),
        name = name,
        description = description,
        durationMinutes = durationMinutes,
    )
