package com.example.calendar.meetingtype

import com.example.calendar.error.NotFoundException
import com.example.calendar.error.ValidationException
import com.example.calendar.model.CreateMeetingTypeRequest
import com.example.calendar.model.FieldError
import org.springframework.stereotype.Service

@Service
class MeetingTypeService(
    private val repository: MeetingTypeRepository,
) {
    fun list(): List<MeetingTypeRecord> = repository.findAll()

    fun get(id: Long): MeetingTypeRecord =
        repository.findById(id).orElseThrow { NotFoundException("Тип встречи не найден") }

    fun create(request: CreateMeetingTypeRequest): MeetingTypeRecord {
        val name = request.name.trim()
        val description = request.description.trim()
        val errors = mutableListOf<FieldError>()
        if (name.isEmpty()) errors += FieldError("name", "Название не может быть пустым")
        if (request.durationMinutes % STEP_MINUTES != 0) {
            errors += FieldError("durationMinutes", "Длительность должна быть кратна $STEP_MINUTES минутам")
        }
        if (errors.isNotEmpty()) throw ValidationException("Некорректные данные запроса", errors)
        return repository.save(
            MeetingTypeRecord(name = name, description = description, durationMinutes = request.durationMinutes),
        )
    }

    private companion object {
        const val STEP_MINUTES = 30
    }
}
