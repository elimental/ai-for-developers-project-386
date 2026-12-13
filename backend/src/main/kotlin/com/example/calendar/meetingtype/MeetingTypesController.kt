package com.example.calendar.meetingtype

import com.example.calendar.api.MeetingTypesApi
import com.example.calendar.model.CreateMeetingTypeRequest
import com.example.calendar.model.MeetingType
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.RestController

@RestController
class MeetingTypesController(
    private val service: MeetingTypeService,
) : MeetingTypesApi {
    override fun meetingTypesList(): ResponseEntity<List<MeetingType>> =
        ResponseEntity.ok(service.list().map { it.toApi() })

    override fun meetingTypesRead(id: Long): ResponseEntity<MeetingType> =
        ResponseEntity.ok(service.get(id).toApi())

    override fun meetingTypesCreate(createMeetingTypeRequest: CreateMeetingTypeRequest): ResponseEntity<MeetingType> =
        ResponseEntity.status(HttpStatus.CREATED).body(service.create(createMeetingTypeRequest).toApi())
}

internal fun MeetingTypeRecord.toApi() =
    MeetingType(
        id = requireNotNull(id),
        name = name,
        description = description,
        durationMinutes = durationMinutes,
    )
