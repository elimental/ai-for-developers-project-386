// PROTOTYPE (wayfinder ticket «Прототип UX»): in-memory stub instead of the real API. Wipe me.
export type MeetingType = { id: number; name: string; description: string; durationMinutes: number }
export type Booking = {
  id: number
  meetingTypeId: number
  guestName: string
  guestEmail: string
  start: Date
  end: Date
}
export type Slot = { start: Date; end: Date }
export type DaySlots = { day: Date; slots: Slot[] }

export class ConflictError extends Error {}

const at = (offsetDays: number, h: number, m = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  d.setHours(h, m, 0, 0)
  return d
}
const plus = (d: Date, min: number) => new Date(d.getTime() + min * 60000)

// "Сегодня" в прототипе — часы браузера; в спеке будет MSK через Clock
function windowDays(): Date[] {
  const out: Date[] = []
  for (let i = 1; i <= 14; i++) {
    const d = at(i, 0)
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(d)
  }
  return out
}

const days = windowDays()
const dayAt = (i: number, h: number, m = 0) => {
  const d = new Date(days[i]); d.setHours(h, m, 0, 0); return d
}

export const store = {
  forceConflict: false,
  nextId: 10,
  types: [
    { id: 1, name: 'Знакомство', description: 'Короткий созвон, чтобы познакомиться и обсудить задачу.', durationMinutes: 30 },
    { id: 2, name: 'Консультация', description: 'Разбор вопроса по вашему проекту.', durationMinutes: 60 },
    { id: 3, name: 'Воркшоп', description: 'Совместная работа над задачей, два часа.', durationMinutes: 120 },
  ] as MeetingType[],
  bookings: [
    { id: 1, meetingTypeId: 2, guestName: 'Прошлый Гость', guestEmail: 'past@example.com', start: at(-1, 11), end: at(-1, 12) },
    { id: 2, meetingTypeId: 1, guestName: 'Анна Смирнова', guestEmail: 'anna@example.com', start: dayAt(0, 10), end: dayAt(0, 10, 30) },
    { id: 3, meetingTypeId: 3, guestName: 'Иван Петров', guestEmail: 'ivan@example.com', start: dayAt(0, 14), end: dayAt(0, 16) },
    // день 2 полностью занят
    { id: 4, meetingTypeId: 3, guestName: 'Ольга К.', guestEmail: 'olga@example.com', start: dayAt(1, 9), end: dayAt(1, 11) },
    { id: 5, meetingTypeId: 3, guestName: 'Пётр Н.', guestEmail: 'petr@example.com', start: dayAt(1, 11), end: dayAt(1, 13) },
    { id: 6, meetingTypeId: 3, guestName: 'Мария Л.', guestEmail: 'maria@example.com', start: dayAt(1, 13), end: dayAt(1, 15) },
    { id: 7, meetingTypeId: 3, guestName: 'Сергей Т.', guestEmail: 'sergey@example.com', start: dayAt(1, 15), end: dayAt(1, 18) },
    { id: 8, meetingTypeId: 2, guestName: 'Дмитрий В.', guestEmail: 'dmitry@example.com', start: dayAt(3, 9, 30), end: dayAt(3, 10, 30) },
  ] as Booking[],
}

const overlaps = (a: Slot, b: Slot) => a.start < b.end && b.start < a.end

export function slotsFor(type: MeetingType): DaySlots[] {
  return windowDays().map((day) => {
    const slots: Slot[] = []
    for (let min = 9 * 60; min + type.durationMinutes <= 18 * 60; min += 30) {
      const start = new Date(day); start.setHours(0, min, 0, 0)
      const s = { start, end: plus(start, type.durationMinutes) }
      if (!store.bookings.some((b) => overlaps(s, b))) slots.push(s)
    }
    return { day, slots }
  })
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function createBooking(type: MeetingType, slot: Slot, guestName: string, guestEmail: string) {
  await delay(500)
  if (store.forceConflict) {
    store.forceConflict = false
    store.bookings.push({ id: store.nextId++, meetingTypeId: 1, guestName: 'Кто-то быстрее', guestEmail: 'x@example.com', start: slot.start, end: slot.end })
    throw new ConflictError()
  }
  if (store.bookings.some((b) => overlaps(slot, b))) throw new ConflictError()
  const b: Booking = { id: store.nextId++, meetingTypeId: type.id, guestName, guestEmail, start: slot.start, end: slot.end }
  store.bookings.push(b)
  return b
}

export async function createType(t: Omit<MeetingType, 'id'>) {
  await delay(300)
  const created = { ...t, id: store.nextId++ }
  store.types.push(created)
  return created
}

export const fmtDay = (d: Date) => d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
export const fmtDayShort = (d: Date) => d.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })
export const fmtTime = (d: Date) => d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
export const dayKey = (d: Date) => d.toDateString()
