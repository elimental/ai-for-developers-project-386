// PROTOTYPE: /admin. ?variant=A (форма + список рядом, группировка по дням) | B (вкладки, таблица, select длительности)
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type Booking, createType, dayKey, fmtDay, fmtTime, store } from './mock'
import { PrototypeSwitcher, useVariant } from './PrototypeSwitcher'
import './prototype.css'

const typeName = (id: number) => store.types.find((t) => t.id === id)?.name ?? '?'

function TypeForm({ select }: { select: boolean }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [dur, setDur] = useState(30)
  const [, force] = useState(0)
  const [err, setErr] = useState<string | null>(null)
  const submit = async () => {
    if (!name.trim()) return setErr('Название обязательно')
    if (dur % 30 !== 0 || dur < 30) return setErr('Длительность — кратно 30 минутам, не меньше 30')
    setErr(null)
    await createType({ name, description, durationMinutes: dur })
    setName(''); setDescription(''); setDur(30); force((n) => n + 1)
  }
  return (
    <div>
      <h2>Новый тип встречи</h2>
      <label className="pt-field">Название <input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label className="pt-field">Описание <textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label>
      <label className="pt-field">Длительность
        {select ? (
          <select value={dur} onChange={(e) => setDur(+e.target.value)}>
            {[30, 60, 90, 120, 180, 240].map((m) => <option key={m} value={m}>{m} мин</option>)}
          </select>
        ) : <input type="number" value={dur} step={30} onChange={(e) => setDur(+e.target.value)} />}
      </label>
      {err && <div className="pt-banner">{err}</div>}
      <button className="pt-primary" onClick={submit}>Создать</button>
      <h3>Созданные типы</h3>
      <ul>{store.types.map((t) => <li key={t.id}>{t.name} — {t.durationMinutes} мин</li>)}</ul>
    </div>
  )
}

function useUpcoming() {
  const [past, setPast] = useState(false)
  const now = new Date()
  const list = store.bookings.filter((b) => past || b.end > now).sort((a, b) => +a.start - +b.start)
  const toggle = <label className="pt-muted"><input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} /> показать прошедшие</label>
  return { list, toggle }
}

function GroupedList() {
  const { list, toggle } = useUpcoming()
  const groups = new Map<string, Booking[]>()
  list.forEach((b) => groups.set(dayKey(b.start), [...(groups.get(dayKey(b.start)) ?? []), b]))
  return (
    <div>
      <h2>Предстоящие встречи ({list.length})</h2>
      {toggle}
      {!list.length && <p className="pt-muted">Пока нет встреч</p>}
      {[...groups.values()].map((bs) => (
        <div key={dayKey(bs[0].start)}>
          <h3>{fmtDay(bs[0].start)}</h3>
          {bs.map((b) => (
            <div key={b.id} className="pt-card">
              <b>{fmtTime(b.start)}–{fmtTime(b.end)}</b> · {typeName(b.meetingTypeId)}<br />
              {b.guestName} <span className="pt-muted">{b.guestEmail}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

function Table() {
  const { list, toggle } = useUpcoming()
  return (
    <div>
      <h2>Предстоящие встречи ({list.length})</h2>
      {toggle}
      <table className="pt-table">
        <thead><tr><th>Когда</th><th>Тип</th><th>Гость</th><th>Email</th></tr></thead>
        <tbody>
          {list.map((b) => (
            <tr key={b.id}>
              <td>{fmtDay(b.start)}, {fmtTime(b.start)}–{fmtTime(b.end)}</td>
              <td>{typeName(b.meetingTypeId)}</td><td>{b.guestName}</td><td>{b.guestEmail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function AdminPage() {
  const v = useVariant('variant', ['A', 'B'])
  const [tab, setTab] = useState<'list' | 'form'>('list')
  return (
    <main className="pt-page pt-wide-page">
      <Link to="/">← На главную</Link>
      <h1>Владелец</h1>
      {v.current === 'A' ? (
        <div className="pt-split"><GroupedList /><TypeForm select={false} /></div>
      ) : (
        <>
          <div className="pt-tabs">
            <button className={tab === 'list' ? 'pt-on' : ''} onClick={() => setTab('list')}>Встречи</button>
            <button className={tab === 'form' ? 'pt-on' : ''} onClick={() => setTab('form')}>Типы встреч</button>
          </div>
          {tab === 'list' ? <Table /> : <TypeForm select />}
        </>
      )}
      <PrototypeSwitcher param="variant" variants={{ A: 'рядом, по дням', B: 'вкладки, таблица' }} />
    </main>
  )
}
