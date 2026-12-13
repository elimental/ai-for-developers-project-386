// PROTOTYPE: гостевой сценарий на существующем маршруте /meeting-types.
// ?variant=A|B|C — выбор слота; ?on409=back|stay — поведение после конфликта.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { type Booking, type MeetingType, type Slot, ConflictError, createBooking, fmtDay, fmtTime, slotsFor, store } from './mock'
import { PrototypeSwitcher, useVariant } from './PrototypeSwitcher'
import { SlotsA, SlotsB, SlotsC } from './SlotPickers'
import './prototype.css'

type Step = 'catalog' | 'slots' | 'form' | 'done'

export default function GuestFlow() {
  const v = useVariant('variant', ['A', 'B', 'C'])
  const c = useVariant('on409', ['back', 'stay'])
  const [step, setStep] = useState<Step>('catalog')
  const [type, setType] = useState<MeetingType | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<string | null>(null)
  const [done, setDone] = useState<Booking | null>(null)

  const submit = async () => {
    if (!type || !slot) return
    setBusy(true)
    try {
      setDone(await createBooking(type, slot, name, email)); setBanner(null); setStep('done')
    } catch (e) {
      if (e instanceof ConflictError) {
        setBanner('Это время только что заняли. Выберите другое.')
        if (c.current === 'back') setStep('slots')
      }
    } finally { setBusy(false) }
  }

  const Picker = { A: SlotsA, B: SlotsB, C: SlotsC }[v.current as 'A']
  const days = type ? slotsFor(type) : []
  const crumbs = type ? `${type.name} · ${type.durationMinutes} мин` : ''

  return (
    <main className="pt-page">
      <Link to="/">← На главную</Link>
      <h1>{step === 'catalog' ? 'Выберите тип встречи' : step === 'done' ? 'Готово' : crumbs}</h1>

      {step === 'catalog' && store.types.map((t) => (
        <button key={t.id} className="pt-card" onClick={() => { setType(t); setBanner(null); setStep('slots') }}>
          <b>{t.name}</b> <span className="pt-muted">{t.durationMinutes} мин</span>
          <div>{t.description}</div>
        </button>
      ))}

      {step === 'slots' && type && (
        <>
          <button className="pt-link" onClick={() => setStep('catalog')}>← другой тип встречи</button>
          {banner && <div className="pt-banner">{banner}</div>}
          <p className="pt-muted">Свободное время на ближайшие 14 дней (будни, 09:00–18:00 МСК)</p>
          <Picker days={days} onPick={(s) => { setSlot(s); setStep('form') }} />
        </>
      )}

      {step === 'form' && slot && (
        <>
          <button className="pt-link" onClick={() => setStep('slots')}>← другое время</button>
          <p><b>{fmtDay(slot.start)}, {fmtTime(slot.start)}–{fmtTime(slot.end)}</b> (МСК)</p>
          {banner && (
            <div className="pt-banner">{banner} <button className="pt-link" onClick={() => setStep('slots')}>Показать свободное время</button></div>
          )}
          <label className="pt-field">Имя <input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="pt-field">Email <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <button className="pt-primary" disabled={busy || !name || !email} onClick={submit}>{busy ? 'Бронируем…' : 'Забронировать'}</button>
        </>
      )}

      {step === 'done' && done && type && (
        <>
          <div className="pt-ok">
            Вы записаны: {type.name}<br />
            {fmtDay(done.start)}, {fmtTime(done.start)}–{fmtTime(done.end)} (МСК)<br />
            {done.guestName}, {done.guestEmail}
          </div>
          <button className="pt-primary" onClick={() => { setStep('catalog'); setName(''); setEmail('') }}>Забронировать ещё</button>
        </>
      )}

      <PrototypeSwitcher param="variant" variants={{ A: 'все дни списком', B: 'сетка + время', C: 'ближайшее + аккордеон' }} showConflictToggle />
      <div className="pt-switcher pt-switcher2">
        поведение после 409:
        {(['back', 'stay'] as const).map((k) => (
          <button key={k} className={c.current === k ? 'pt-on' : ''} onClick={() => c.set(k)}>
            {k === 'back' ? 'назад к слотам' : 'остаться в форме'}
          </button>
        ))}
      </div>
    </main>
  )
}
