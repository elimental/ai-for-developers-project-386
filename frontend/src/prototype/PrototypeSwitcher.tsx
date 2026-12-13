/// <reference types="vite/client" />
// PROTOTYPE: floating variant switcher. Hidden in production builds.
import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { store } from './mock'

export function useVariant(param: string, keys: string[]) {
  const [params, setParams] = useSearchParams()
  const current = keys.includes(params.get(param) ?? '') ? params.get(param)! : keys[0]
  const set = (k: string) => setParams((p) => { p.set(param, k); return p }, { replace: true })
  return { current, set }
}

export function PrototypeSwitcher({ param, variants, showConflictToggle }: {
  param: string
  variants: Record<string, string>
  showConflictToggle?: boolean
}) {
  const keys = Object.keys(variants)
  const { current, set } = useVariant(param, keys)
  const step = (d: number) => set(keys[(keys.indexOf(current) + d + keys.length) % keys.length])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (import.meta.env.PROD) return null
  return (
    <div className="pt-switcher">
      <button onClick={() => step(-1)}>←</button>
      <span>{current} ({variants[current]})</span>
      <button onClick={() => step(1)}>→</button>
      {showConflictToggle && (
        <label>
          <input type="checkbox" defaultChecked={store.forceConflict} onChange={(e) => (store.forceConflict = e.target.checked)} />
          следующая бронь → 409
        </label>
      )}
    </div>
  )
}
