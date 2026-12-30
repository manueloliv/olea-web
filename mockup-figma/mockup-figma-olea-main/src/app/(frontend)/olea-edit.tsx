'use client'

import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { idOf, kinds, type Dish, type Draft, type Lang, type Session, type Term, type Text } from '@/lib/olea'
import { saveDish, saveTerm, uploadPhoto } from './olea-actions'
import { BackButton, Empty, Icon, IconButton, Photo, eyebrow, field, filterControl, heading, label, panel, primary, secondary, termName, tertiary, type Notice } from './olea-ui'

const ingredient = () => ({ name: '', namePt: '', item: '', amount: '', measure: '', allergens: [] as string[] })
const step = () => ({ text: '', textPt: '', minutes: 0, seconds: 0 })

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <fieldset className={`${panel} min-w-0 p-4 sm:p-5`}><legend className="px-2 font-display text-xl font-semibold">{title}</legend>{children}</fieldset>
}

function initial(original?: Dish): Draft {
  return {
    title: original?.title ?? '', titlePt: original?.titlePt ?? '', description: original?.description ?? '', descriptionPt: original?.descriptionPt ?? '', category: idOf(original?.category),
    time: original?.time ?? 25, servings: original?.servings ?? 2, difficulty: original?.difficulty ?? 'easy', video: original?.video ?? '',
    ingredients: original?.ingredients?.map(i => ({ name: i.name, namePt: i.namePt ?? '', item: idOf(i.item), amount: i.amount == null ? '' : String(i.amount), measure: idOf(i.measure), allergens: (i.allergens ?? []).map(idOf) })) ?? [ingredient()],
    steps: original?.steps?.map(s => ({ text: s.text, textPt: s.textPt ?? '', minutes: s.minutes ?? 0, seconds: s.seconds ?? 0 })) ?? [step()],
  }
}

export function Editor({ original, terms, t, lang, back, onSaved }: { original?: Dish; terms: Term[]; t: Text; lang: Lang; back: () => void; onSaved: (slug: string) => Promise<void> }) {
  const [draft, setDraft] = useState(() => initial(original))
  const [photos, setPhotos] = useState<(Dish['photos'][number] | File)[]>(original?.photos ?? [])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const areas = useRef<Record<number, HTMLTextAreaElement | null>>({})
  const enabled = (kind: Term['kind']) => terms.filter(term => term.kind === kind && term.enabled)
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(prev => ({ ...prev, [key]: value }))
  const updateIngredient = (index: number, value: Partial<Draft['ingredients'][number]>) => update('ingredients', draft.ingredients.map((item, i) => i === index ? { ...item, ...value } : item))
  const updateStep = (index: number, value: Partial<Draft['steps'][number]>) => update('steps', draft.steps.map((item, i) => i === index ? { ...item, ...value } : item))
  function move(index: number, delta: number) {
    const next = [...draft.steps]
    ;[next[index], next[index + delta]] = [next[index + delta], next[index]]
    update('steps', next)
  }
  function format(index: number, marker: string) {
    const area = areas.current[index]
    if (!area) return
    const { selectionStart: start, selectionEnd: end, value } = area
    updateStep(index, { text: `${value.slice(0, start)}${marker}${value.slice(start, end)}${marker}${value.slice(end)}` })
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(start + marker.length, end + marker.length) })
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setError('')
    if (!draft.title.trim() || !draft.description.trim() || !draft.category || draft.ingredients.some(i => !i.name.trim()) || draft.steps.some(s => !s.text.trim())) return setError(t.required)
    setBusy(true)
    try {
      const ids: string[] = []
      for (const photo of photos) {
        if (!(photo instanceof File)) { ids.push(photo.id); continue }
        const form = new FormData()
        form.set('photo', photo)
        form.set('alt', draft.title)
        const response = await uploadPhoto(form)
        if (!response.ok || !response.id) { setError(`${t.photos}: ${t.error}`); return }
        ids.push(response.id)
      }
      const result = await saveDish(original?.id ?? null, draft, ids)
      if (result.ok && result.slug) await onSaved(result.slug)
      else setError(!result.ok && result.error === 'invalid' ? t.required : t.error)
    } catch { setError(t.error) } finally { setBusy(false) }
  }

  const choices = (kind: Term['kind'], value: string) => <><option value="">{t.none}</option>{enabled(kind).map(term => <option key={term.id} value={term.id}>{termName(term, lang)}</option>)}{value && !enabled(kind).some(term => term.id === value) && <option value={value}>{t.disabled}</option>}</>
  return <section className="max-w-4xl">
    <BackButton onClick={back} text={t.back} className="mb-4"/>
    <h1 className={`${heading} mb-6`}>{original ? t.edit : t.new}</h1>
    <form onSubmit={submit} className="grid gap-5">
      <Group title={`1. ${t.details}`}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>{t.name} · ES<input className={field} required maxLength={140} value={draft.title} onChange={e => update('title', e.target.value)}/></label>
          <label className={label}>{t.name} · PT<input className={field} maxLength={140} value={draft.titlePt} onChange={e => update('titlePt', e.target.value)}/></label>
          <label className={label}>{t.description} · ES<textarea className={field} required rows={3} maxLength={700} value={draft.description} onChange={e => update('description', e.target.value)}/></label>
          <label className={label}>{t.description} · PT<textarea className={field} rows={3} maxLength={700} value={draft.descriptionPt} onChange={e => update('descriptionPt', e.target.value)}/></label>
          <label className={label}>{t.category}<select className={field} required value={draft.category} onChange={e => update('category', e.target.value)}>{choices('category', draft.category)}</select></label>
          <label className={label}>{t.difficulty}<select className={field} value={draft.difficulty} onChange={e => update('difficulty', e.target.value as Draft['difficulty'])}>{(['easy', 'medium', 'advanced'] as const).map(level => <option key={level} value={level}>{t[level]}</option>)}</select></label>
          <label className={label}>{t.time} ({t.minutes.toLowerCase()})<input className={field} type="number" min={1} max={1440} required value={draft.time} onChange={e => update('time', e.target.valueAsNumber || 0)}/></label>
          <label className={label}>{t.servings}<input className={field} type="number" min={1} max={100} required value={draft.servings} onChange={e => update('servings', e.target.valueAsNumber || 0)}/></label>
        </div>
      </Group>
      <Group title={`2. ${t.photos}`}>
        <p className="mb-3 text-sm text-muted">{t.maxPhotos}</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {photos.map((p, i) => <div key={i} className="flex items-center gap-2 rounded-xl border border-soft-line bg-cream p-2">
            {p instanceof File ? <span className="max-w-36 truncate text-sm">{p.name}</span> : <Photo photo={p} sizes="56px" className="size-14 rounded-lg"/>}
            <IconButton icon="close" text={`${t.remove} ${i + 1}`} onClick={() => setPhotos(values => values.filter((_, index) => index !== i))}/>
          </div>)}
        </div>
        <label className={`${secondary} relative w-fit focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-55`}><Icon name="upload"/>{t.add} {t.photos.toLowerCase()} ({photos.length}/5)<input type="file" className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed" multiple disabled={photos.length >= 5} accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => {
          const next = [...Array.from(e.target.files ?? [])]
          e.target.value = ''
          if (next.some(f => f.size > 5 * 1024 * 1024) || photos.length + next.length > 5) return setError(t.maxPhotos)
          setError(''); setPhotos(prev => [...prev, ...next])
        }}/></label>
        <label className={`${label} mt-4`}>{t.linkVideo}<input type="url" placeholder="https://…" className={field} value={draft.video} onChange={e => update('video', e.target.value)}/></label>
      </Group>
      <Group title={`3. ${t.ingredients}`}>
        <p className="mb-3 text-sm text-muted">{lang === 'es' ? 'Elige un ingrediente del catálogo o escribe el tuyo. La cantidad es opcional para ingredientes al gusto.' : 'Escolha um ingrediente do catálogo ou digite o seu. A quantidade é opcional para ingredientes a gosto.'}</p>
        <div className="grid gap-3">{draft.ingredients.map((row, i) => <div key={i} className="grid gap-3 rounded-2xl border border-soft-line bg-cream p-3 sm:grid-cols-2">
          <div className="flex items-center justify-between sm:col-span-2"><span className={`${eyebrow} text-muted`}>{t.ingredient} {i + 1}</span><IconButton icon="close" text={`${t.remove} ${t.ingredient} ${i + 1}`} disabled={draft.ingredients.length === 1} onClick={() => update('ingredients', draft.ingredients.filter((_, index) => index !== i))}/></div>
          <label className={label}>{t.ingredient} · {t.collection}<select className={field} value={row.item} onChange={e => { const item = terms.find(a => a.id === e.target.value); updateIngredient(i, { item: e.target.value, ...(item ? { name: item.name, namePt: item.namePt ?? '' } : {}) }) }}>{choices('ingredient', row.item)}</select></label>
          <label className={label}>{t.name} · ES<input required className={field} maxLength={140} value={row.name} onChange={e => updateIngredient(i, { name: e.target.value })}/></label>
          <label className={label}>{t.name} · PT<input className={field} maxLength={140} value={row.namePt} onChange={e => updateIngredient(i, { namePt: e.target.value })}/></label>
          <label className={label}>{t.quantity}<input type="number" min={0} max={100000} step="any" className={field} value={row.amount} onChange={e => updateIngredient(i, { amount: e.target.value })}/></label>
          <label className={label}>{t.measure}<select className={field} value={row.measure} onChange={e => updateIngredient(i, { measure: e.target.value })}>{choices('measure', row.measure)}</select></label>
          <fieldset className="min-w-0 sm:col-span-2"><legend className="text-sm font-semibold">{t.allergen}</legend><div className="mt-1 flex flex-wrap gap-2">{enabled('allergen').map(a => <label key={a.id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-soft-line bg-paper px-2.5 text-sm"><input type="checkbox" checked={row.allergens.includes(a.id)} onChange={() => updateIngredient(i, { allergens: row.allergens.includes(a.id) ? row.allergens.filter(id => id !== a.id) : [...row.allergens, a.id] })} className="size-4 accent-olive"/><span>{a.symbol} {termName(a, lang)}</span></label>)}</div></fieldset>
        </div>)}</div>
        <button type="button" className={`${secondary} mt-3`} disabled={draft.ingredients.length >= 60} onClick={() => update('ingredients', [...draft.ingredients, ingredient()])}><Icon name="add"/>{t.add} {t.ingredient.toLowerCase()}</button>
      </Group>
      <Group title={`4. ${t.steps}`}>
        <div className="grid gap-3">{draft.steps.map((row, i) => <div className="rounded-2xl border border-soft-line bg-cream p-3" key={i}>
          <div className="flex flex-wrap items-center justify-between gap-2"><p className={eyebrow}>{t.step} {i + 1}</p><div className="flex flex-wrap gap-2">
            <IconButton icon="arrow_upward" text={t.previous} disabled={!i} onClick={() => move(i, -1)}/>
            <IconButton icon="arrow_downward" text={t.next} disabled={i === draft.steps.length - 1} onClick={() => move(i, 1)}/>
            <IconButton icon="close" text={`${t.remove} ${t.step}`} disabled={draft.steps.length === 1} onClick={() => update('steps', draft.steps.filter((_, index) => index !== i))}/>
          </div></div>
          <div className="my-2 inline-flex items-center rounded-xl border border-line bg-paper" role="group" aria-label={lang === 'es' ? 'Formato del texto' : 'Formatação do texto'}>
            {([['format_bold', lang === 'es' ? 'Negrita' : 'Negrito', '**'], ['format_italic', lang === 'es' ? 'Cursiva' : 'Itálico', '_'], ['format_strikethrough', 'Tachado', '~~']] as const).map(([icon, text, marker]) => <IconButton key={icon} icon={icon} text={text} tone="quiet" onMouseDown={e => e.preventDefault()} onClick={() => format(i, marker)}/>)}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>{t.step} · ES<textarea ref={el => { areas.current[i] = el }} required rows={3} maxLength={3500} className={field} value={row.text} onChange={e => updateStep(i, { text: e.target.value })}/></label>
            <label className={label}>{t.step} · PT<textarea rows={3} maxLength={3500} className={field} value={row.textPt} onChange={e => updateStep(i, { textPt: e.target.value })}/></label>
          </div>
          <div className="mt-3 grid max-w-72 grid-cols-2 gap-3">
            <label className={label}>{t.minutes}<input value={row.minutes} onChange={e => updateStep(i, { minutes: e.target.valueAsNumber || 0 })} type="number" min={0} max={180} className={field}/></label>
            <label className={label}>{t.seconds}<input value={row.seconds} onChange={e => updateStep(i, { seconds: e.target.valueAsNumber || 0 })} type="number" min={0} max={59} className={field}/></label>
          </div>
        </div>)}</div>
        <button type="button" disabled={draft.steps.length >= 50} className={`${secondary} mt-3`} onClick={() => update('steps', [...draft.steps, step()])}><Icon name="add"/>{t.add} {t.step.toLowerCase()}</button>
      </Group>
      {error && <div role="alert" className="rounded-xl border border-line bg-rose p-3 text-sm">{error}</div>}
      <div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} className={secondary} onClick={back}>{t.cancel}</button><button type="submit" disabled={busy} className={primary}><Icon name={busy ? 'pending' : 'save'}/>{t.save}</button></div>
    </form>
  </section>
}

export function Profile({ t, lang, dark, changeLanguage, changeTheme, session, onSession, notify, go }: {
  t: Text; lang: Lang; dark: boolean; changeLanguage: () => void; changeTheme: () => void; session: Session | null; onSession: () => Promise<void>; notify: (n: Notice) => void; go: (path: string) => void
}) {
  const [signup, setSignup] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function authAction(action: string, email?: FormDataEntryValue | null, password?: FormDataEntryValue | null) {
    setBusy(true)
    setError('')
    try {
      const result = await fetch('/olea-session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, email, password }) })
      if (!result.ok) {
        setError(action === 'logout' ? t.error : lang === 'es' ? 'Revisa el correo y la contraseña (mínimo 8 caracteres). Si ya tienes cuenta, elige iniciar sesión.' : 'Verifique o e-mail e a senha (mínimo de 8 caracteres). Se já tem conta, escolha entrar.')
        return
      }
      await onSession()
      notify({ title: action === 'logout' ? t.logout : t.done })
    } catch { setError(t.error) } finally { setBusy(false) }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    void authAction(signup ? 'signup' : 'login', data.get('email'), data.get('password'))
  }
  return <section className="max-w-2xl">
    <h1 className={`${heading} mb-6`}>{t.profile}</h1>
    <div className={`${panel} mb-4 grid gap-2 p-4 sm:p-5`}>
      <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-sm font-semibold"><Icon name="dark_mode"/>{t.theme}</span><button role="switch" aria-checked={dark} aria-label={t.theme} onClick={changeTheme} className={`${secondary} min-w-20`}>{dark ? t.enabled : t.disabled}</button></div>
      <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-sm font-semibold"><Icon name="language"/>{t.language}</span><button className={secondary} onClick={changeLanguage}>{lang === 'es' ? 'Español' : 'Português'}</button></div>
      <button className={`${secondary} mt-1 justify-start`} onClick={() => go('archive')}><Icon name="inventory_2"/>{t.archive}</button>
      {session?.admin && <button className={`${secondary} justify-start`} onClick={() => go('admin')}><Icon name="settings"/>{t.admin}</button>}
    </div>
    <section className={`${panel} p-4 sm:p-5`}>
      <h2 className="font-display text-2xl font-semibold">{t.account}</h2>
      {session ? <div className="mt-3">
        <p className="mb-3 break-all text-sm text-muted">{session.name}</p>
          <button disabled={busy} className={tertiary} onClick={() => notify({ title: t.logout, action: t.logout, confirm: async () => { notify({ title: t.logout }); await authAction('logout') } })}><Icon name="logout"/>{t.logout}</button>
      </div> : <form onSubmit={submit} className="mt-3 grid gap-3">
        <p className="text-sm text-muted">{t.accountBody}</p>
        <label className={label}>{t.email}<input name="email" type="email" autoComplete="email" required className={field}/></label>
        <label className={label}>{t.password}<input name="password" type="password" minLength={8} maxLength={128} autoComplete={signup ? 'new-password' : 'current-password'} required className={field}/></label>
        <div className="flex flex-wrap gap-2"><button disabled={busy} type="submit" className={primary}><Icon name="login"/>{signup ? t.signup : t.login}</button><button type="button" onClick={() => { setSignup(v => !v); setError('') }} className={secondary}>{signup ? t.login : t.signup}</button></div>
      </form>}
      {error && <p role="alert" className="mt-3 rounded-xl border border-line bg-rose p-3 text-sm">{error}</p>}
    </section>
  </section>
}

export function Administration({ t, lang, terms, notify, refresh, openArchive }: { t: Text; lang: Lang; terms: Term[]; notify: (n: Notice) => void; refresh: () => Promise<void>; openArchive: () => void }) {
  const [kind, setKind] = useState<Term['kind']>('category')
  const [busy, setBusy] = useState(false)
  const names = { category: t.categories, ingredient: t.ingredients, measure: t.measures, allergen: t.allergen }
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true)
    try {
      const result = await saveTerm(null, { kind, name: String(data.get('name') ?? ''), namePt: String(data.get('namePt') ?? ''), symbol: String(data.get('symbol') ?? '') })
      if (!result.ok) return notify({ title: t.error })
      form.reset()
      await refresh()
      notify({ title: t.done })
    } catch { notify({ title: t.error }) } finally { setBusy(false) }
  }
  return <section className="max-w-4xl">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className={heading}>{t.admin}</h1><button className={secondary} onClick={openArchive}><Icon name="inventory_2"/>{t.archive}</button></div>
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={t.admin}>{kinds.map(k => <button className={filterControl} aria-pressed={k === kind} key={k} onClick={() => setKind(k)}>{names[k]}</button>)}</div>
    <form className={`${panel} mb-4 grid gap-3 p-4 sm:grid-cols-2`} onSubmit={add}>
      <label className={label}>{t.name} · ES<input required maxLength={100} name="name" className={field}/></label>
      <label className={label}>{t.name} · PT<input maxLength={100} name="namePt" className={field}/></label>
      {['allergen', 'measure'].includes(kind) && <label className={label}>{kind === 'allergen' ? 'Emoji' : lang === 'es' ? 'Abreviatura' : 'Abreviação'}<input maxLength={24} name="symbol" className={field}/></label>}
      <button className={`${primary} w-fit self-end`} disabled={busy} type="submit"><Icon name="add"/>{t.add}</button>
    </form>
    {terms.some(term => term.kind === kind) ? <ul className={`${panel} divide-y divide-soft-line px-4`}>{terms.filter(term => term.kind === kind).map(term => <li key={term.id} className="flex min-h-16 flex-wrap items-center justify-between gap-2 py-2 text-sm">
      <span className="font-semibold">{kind === 'allergen' && term.symbol ? `${term.symbol} ` : ''}{termName(term, lang)}</span>
      <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-1 text-xs ${term.enabled ? 'bg-sage' : 'bg-rose'}`}>{term.enabled ? t.enabled : t.disabled}</span><button className={secondary} onClick={() => notify({ title: term.enabled ? t.disable : t.enable, message: termName(term, lang), action: term.enabled ? t.disable : t.enable, confirm: async () => {
        try { const result = await saveTerm(term.id, { enabled: !term.enabled }); if (!result.ok) return notify({ title: t.error }); await refresh(); notify({ title: term.enabled ? t.disabled : t.enabled }) } catch { notify({ title: t.error }) }
      } })}>{term.enabled ? t.disable : t.enable}</button></div>
    </li>)}</ul> : <Empty title={t.empty}/>}
  </section>
}
