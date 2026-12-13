// PROTOTYPE: три варианта выбора слота. Вход один и тот же — плоский список по дням окна записи.
import { useState } from 'react'
import { type DaySlots, type Slot, dayKey, fmtDay, fmtDayShort, fmtTime } from './mock'

type Props = { days: DaySlots[]; onPick: (s: Slot) => void }

const Chip = ({ s, onPick }: { s: Slot; onPick: (s: Slot) => void }) => (
  <button className="pt-chip" onClick={() => onPick(s)}>{fmtTime(s.start)}</button>
)

/** A: все рабочие дни окна подряд, пустые — серым */
export function SlotsA({ days, onPick }: Props) {
  return (
    <div>
      {days.map(({ day, slots }) => (
        <div key={dayKey(day)} className={`pt-dayrow ${slots.length ? '' : 'pt-empty'}`}>
          <div className="pt-dayname">{fmtDay(day)}</div>
          <div className="pt-chips">
            {slots.length ? slots.map((s) => <Chip key={+s.start} s={s} onPick={onPick} />) : <em>нет свободного времени</em>}
          </div>
        </div>
      ))}
    </div>
  )
}

/** B: сетка недель (пн–пт) + время выбранного дня справа */
export function SlotsB({ days, onPick }: Props) {
  const first = days.find((d) => d.slots.length)
  const [sel, setSel] = useState<string | null>(first ? dayKey(first.day) : null)
  const weeks: (DaySlots | null)[][] = []
  days.forEach((d) => {
    const wd = (d.day.getDay() + 6) % 7 // пн=0
    if (!weeks.length || wd === 0) weeks.push([null, null, null, null, null])
    weeks[weeks.length - 1][wd] = d
  })
  const selected = days.find((d) => dayKey(d.day) === sel)
  return (
    <div className="pt-split">
      <div>
        <div className="pt-grid pt-gridhead">{['Пн', 'Вт', 'Ср', 'Чт', 'Пт'].map((n) => <div key={n}>{n}</div>)}</div>
        {weeks.map((w, i) => (
          <div className="pt-grid" key={i}>
            {w.map((d, j) => d ? (
              <button key={j} disabled={!d.slots.length} className={`pt-cell ${sel === dayKey(d.day) ? 'pt-on' : ''}`} onClick={() => setSel(dayKey(d.day))}>
                <b>{d.day.getDate()}</b>
                <small>{d.slots.length ? `${d.slots.length} св.` : 'занято'}</small>
              </button>
            ) : <div key={j} />)}
          </div>
        ))}
      </div>
      <div>
        <h3>{selected ? fmtDay(selected.day) : 'Выберите день'}</h3>
        <div className="pt-chips">{selected?.slots.map((s) => <Chip key={+s.start} s={s} onPick={onPick} />)}</div>
      </div>
    </div>
  )
}

/** C: «ближайшее время» + аккордеон только по дням со слотами */
export function SlotsC({ days, onPick }: Props) {
  const withSlots = days.filter((d) => d.slots.length)
  const hidden = days.length - withSlots.length
  const nearest = withSlots.flatMap((d) => d.slots).slice(0, 3)
  return (
    <div>
      <h3>Ближайшее свободное время</h3>
      <div className="pt-chips">
        {nearest.map((s) => (
          <button key={+s.start} className="pt-chip pt-wide" onClick={() => onPick(s)}>{fmtDayShort(s.start)}, {fmtTime(s.start)}</button>
        ))}
      </div>
      <h3>Другие дни</h3>
      {withSlots.map(({ day, slots }, i) => (
        <details key={dayKey(day)} open={i === 0} className="pt-acc">
          <summary>{fmtDay(day)} <small>({slots.length})</small></summary>
          <div className="pt-chips">{slots.map((s) => <Chip key={+s.start} s={s} onPick={onPick} />)}</div>
        </details>
      ))}
      {hidden > 0 && <p className="pt-muted">Дней без свободного времени: {hidden} — не показаны</p>}
    </div>
  )
}
