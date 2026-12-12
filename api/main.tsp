import "@typespec/http";
import "@typespec/openapi3";

using TypeSpec.Http;

@service(#{ title: "Calendar API" })
@server("http://localhost:8080", "Local server")
namespace CalendarApi;

model MeetingType {
  id: int64;
  name: string;
  description: string;
  durationMinutes: int32;
}

model CreateMeetingTypeRequest {
  name: string;
  description: string;
  durationMinutes: int32;
}

model Booking {
  id: int64;
  meetingTypeId: int64;
  guestName: string;
  guestEmail: string;
  startTime: utcDateTime;
  endTime: utcDateTime;
}

model CreateBookingRequest {
  meetingTypeId: int64;
  guestName: string;
  guestEmail: string;
  startTime: utcDateTime;
}

model AvailableSlot {
  startTime: utcDateTime;
  endTime: utcDateTime;
}

model ErrorResponse {
  message: string;
}

@route("/meeting-types")
interface MeetingTypes {
  @get list(): MeetingType[];
  @post create(@body body: CreateMeetingTypeRequest): MeetingType;
  @get read(@path id: int64):
    | MeetingType
    | {
        @statusCode statusCode: 404;
        @body body: ErrorResponse;
      };
}

@route("/meeting-types/{meetingTypeId}/slots")
interface Slots {
  @get list(@path meetingTypeId: int64): AvailableSlot[];
}

@route("/bookings")
interface Bookings {
  @get list(): Booking[];
  @post create(@body body: CreateBookingRequest):
    | Booking
    | {
        @statusCode statusCode: 409;
        @body body: ErrorResponse;
      };
}
