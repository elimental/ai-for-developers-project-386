import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Booking } from '../api/generated'
import { formatDay, formatTime } from '../time'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; bookings: Booking[] }

function MeetingsTab() {
  const [includePast, setIncludePast] = useState(false)
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    let active = true
    setState({ status: 'loading' })
    api
      .bookingsList({ includePast: includePast ? true : undefined })
      .then((response) => active && setState({ status: 'ready', bookings: response.data }))
      .catch(() => active && setState({ status: 'error' }))
    return () => {
      active = false
    }
  }, [includePast])

  return (
    <section aria-labelledby="meetings-title">
      {state.status === 'ready' ? (
        <h2 id="meetings-title">
          {includePast ? 'Все встречи' : 'Предстоящие встречи'} ({state.bookings.length})
        </h2>
      ) : (
        <h2 id="meetings-title">{includePast ? 'Все встречи' : 'Предстоящие встречи'}</h2>
      )}
      <label className="checkbox">
        <input
          type="checkbox"
          checked={includePast}
          onChange={(e) => setIncludePast(e.target.checked)}
        />
        показать прошедшие
      </label>
      {state.status === 'loading' && <p>Загрузка…</p>}
      {state.status === 'error' && <p role="alert">Не удалось загрузить встречи.</p>}
      {state.status === 'ready' && state.bookings.length === 0 && <p>Пока нет встреч</p>}
      {state.status === 'ready' && state.bookings.length > 0 && (
        <table className="meetings">
          <thead>
            <tr>
              <th>Когда</th>
              <th>Тип</th>
              <th>Гость</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody>
            {state.bookings.map((booking) => (
              <tr key={booking.id}>
                <td>
                  {formatDay(booking.startTime)}, {formatTime(booking.startTime)}–
                  {formatTime(booking.endTime)}
                </td>
                <td>{booking.meetingTypeName}</td>
                <td>{booking.guestName}</td>
                <td>{booking.guestEmail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

export default MeetingsTab
