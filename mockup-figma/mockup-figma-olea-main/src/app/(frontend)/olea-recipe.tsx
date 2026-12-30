'use client'

import { useEffect, useRef, useState } from 'react'
import { localized, type Dish, type Lang, type Text } from '@/lib/olea'
import { BackButton, Icon, IconButton, Meta, Photo, Popup, RichText, eyebrow, heading, panel, primary, secondary, termName, type Notice } from './olea-ui'

const equivalent: Record<string, { factor: number; unit: string }> = {
  g: { factor: 1 / 28.349523125, unit: 'oz' }, oz: { factor: 28.349523125, unit: 'g' },
  ml: { factor: 1 / 240, unit: 'taza' }, taza: { factor: 240, unit: 'ml' },
}
function formatAmount(number: number, lang: Lang) {
  return new Intl.NumberFormat(lang === 'pt' ? 'pt-BR' : 'es', { maximumFractionDigits: 2 }).format(number)
}

export function Detail({ recipe, t, lang, saved, toggleSaved, back, edit, cook, toggleEnabled, notify }: {
  recipe: Dish; t: Text; lang: Lang; saved: boolean; toggleSaved: () => void; back: () => void; edit: () => void; cook: () => void; toggleEnabled: () => void; notify: (n: Notice | null) => void
}) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const [servings, setServings] = useState(recipe.servings)
  const [converted, setConverted] = useState(false)
  const [checked, setChecked] = useState<number[]>([])
  const swipe = useRef<number | null>(null)
  const title = localized(recipe.title, recipe.titlePt, lang)
  const imageCount = recipe.photos.length
  const selectPhoto = (next: number) => { if (imageCount) setPhotoIndex((next + imageCount) % imageCount) }
  const share = async () => {
    const url = new URL(window.location.href)
    url.hash = `recipe/${recipe.slug}`
    try {
      await navigator.clipboard.writeText(url.href)
      notify({ title: t.copied, link: url.href })
    } catch { notify({ title: t.share, message: t.copyLink, link: url.href }) }
  }
  return <article data-print className="max-w-[1120px]">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-soft-line pb-3 print:hidden">
      <BackButton onClick={back} text={t.back}/>
      <div className="flex flex-wrap gap-2">
        <IconButton icon="favorite" tone="favorite" text={t.favorites} aria-pressed={saved} filled={saved} onClick={toggleSaved}/>
        {recipe.editable && <><IconButton icon="edit" text={t.edit} onClick={edit}/><IconButton icon={recipe.enabled ? 'delete' : 'settings_backup_restore'} tone={recipe.enabled ? 'warning' : 'neutral'} text={recipe.enabled ? t.disable : t.restore} onClick={toggleEnabled}/></>}
        {recipe.enabled && <button className={secondary} onClick={share}><Icon name="share"/>{t.share}</button>}
        <button className={secondary} onClick={() => notify({ title: t.pdf, message: t.printHint, action: t.pdf, confirm: async () => { notify(null); window.setTimeout(() => window.print(), 120) } })}><Icon name="picture_as_pdf"/>{t.pdf}</button>
      </div>
    </div>
    <div className="grid gap-5 md:grid-cols-[1.05fr_1fr] md:items-center lg:gap-8 print:block">
      <section className="order-2 md:order-1">
        <p className={`${eyebrow} text-muted`}>{recipe.enabled ? termName(recipe.category, lang) : t.disabled}</p>
        <h1 className={`${heading} mt-2`}>{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{localized(recipe.description, recipe.descriptionPt, lang)}</p>
        <div className="mt-4"><Meta recipe={recipe} t={t}/></div>
        <div className="mt-5 flex flex-wrap gap-2 print:hidden">
          {recipe.enabled && <button onClick={cook} className={primary}><Icon name="skillet"/>{t.cook}</button>}
          {recipe.video && /^https?:\/\//i.test(recipe.video) && <a href={recipe.video} className={secondary} target="_blank" rel="noreferrer"><Icon name="play_circle"/>{t.video}</a>}
        </div>
      </section>
      <section className="order-1 w-full max-w-[500px] md:order-2 print:hidden">
        <div onTouchStart={e => { swipe.current = e.touches[0]?.clientX ?? null }} onTouchEnd={e => {
          const end = e.changedTouches[0]?.clientX
          if (swipe.current != null && end != null && Math.abs(swipe.current - end) > 42) selectPhoto(photoIndex + (end < swipe.current ? 1 : -1))
          swipe.current = null
        }} className="relative">
          <Photo photo={recipe.photos[photoIndex]} sizes="(min-width: 1100px) 460px, (min-width: 768px) 44vw, (min-width: 540px) 500px, 92vw" className="aspect-[1.65] w-full rounded-[20px] border border-soft-line"/>
          {imageCount > 1 && <><IconButton icon="chevron_left" shape="circle" text={t.previous} onClick={() => selectPhoto(photoIndex - 1)} className="absolute top-1/2 left-2 -translate-y-1/2 shadow-sm"/><IconButton icon="chevron_right" shape="circle" text={t.next} onClick={() => selectPhoto(photoIndex + 1)} className="absolute top-1/2 right-2 -translate-y-1/2 shadow-sm"/></>}
        </div>
        {imageCount > 1 && <div className="flex justify-center" role="group" aria-label={t.photos}>{recipe.photos.map((p, i) => <button key={p.id} className="grid size-11 cursor-pointer place-items-center rounded-full" aria-label={`${t.photos} ${i + 1}/${imageCount}`} aria-pressed={photoIndex === i} onClick={() => selectPhoto(i)}><span className={`size-2.5 rounded-full border border-line ${i === photoIndex ? 'bg-olive' : 'bg-sage'}`}/></button>)}</div>}
      </section>
    </div>
    <div className="mt-7 grid gap-4 md:grid-cols-[0.82fr_1fr] print:block">
      <section className={`${panel} p-4 sm:p-5 print:mb-5`}>
        <h2 className="font-display text-2xl font-semibold">{t.ingredients}</h2>
        <div className="my-3 flex flex-wrap items-center gap-2 print:hidden">
          <span className="mr-1 text-sm font-medium">{t.servings}</span>
          <div className="inline-flex items-center rounded-xl border border-line bg-paper">
            <IconButton icon="remove" tone="quiet" text={`${t.remove} ${t.servings}`} disabled={servings <= 1} onClick={() => setServings(s => s - 1)}/>
            <output aria-live="polite" className="min-w-7 text-center text-sm font-semibold tabular-nums">{servings}</output>
            <IconButton icon="add" tone="quiet" text={`${t.add} ${t.servings}`} disabled={servings >= 100} onClick={() => setServings(s => s + 1)}/>
          </div>
          <button className={secondary} aria-pressed={converted} onClick={() => setConverted(v => !v)}><Icon name="swap_horiz"/>{converted ? t.metric : t.convert}</button>
        </div>
        <p className="hidden text-sm print:my-3 print:block">{t.servings}: {servings}</p>
        <ul className="divide-y divide-soft-line">
          {(recipe.ingredients ?? []).map((item, i) => {
            const unit = typeof item.measure === 'object' && item.measure ? item.measure.symbol : null
            const conversion = unit && equivalent[unit]
            const number = item.amount == null ? null : item.amount * servings / recipe.servings
            const shownUnit = unit === 'taza' && lang === 'pt' ? 'xícara' : unit
            const newUnit = conversion ? (conversion.unit === 'taza' && lang === 'pt' ? 'xícara' : conversion.unit) : ''
            return <li key={item.id ?? i} className="py-1">
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" checked={checked.includes(i)} onChange={() => setChecked(values => values.includes(i) ? values.filter(n => n !== i) : [...values, i])} className="size-5 shrink-0 accent-olive print:hidden"/>
                <span className={checked.includes(i) ? 'line-through' : ''}>{number != null && <b>{formatAmount(number, lang)} {shownUnit} </b>}{localized(item.name, item.namePt, lang)}</span>
                {converted && conversion && number != null && <span className="rounded-full bg-beige px-2 py-0.5 text-xs">≈ {formatAmount(number * conversion.factor, lang)} {newUnit}</span>}
                {(item.allergens ?? []).map(a => typeof a === 'object' && a.symbol ? <span key={a.id} role="img" aria-label={termName(a, lang)} title={termName(a, lang)}>{a.symbol}</span> : null)}
              </label>
            </li>
          })}
        </ul>
      </section>
      <section className={`${panel} p-4 sm:p-5`}>
        <h2 className="font-display text-2xl font-semibold">{t.steps}</h2>
        <ol className="mt-4 grid gap-4">{(recipe.steps ?? []).map((step, i) => <li key={step.id ?? i} className="flex gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sage text-sm font-semibold">{i + 1}</span>
          <div className="min-w-0 pt-1 text-sm leading-relaxed"><p className="whitespace-pre-line"><RichText text={localized(step.text, step.textPt, lang)}/></p>{!!(step.minutes || step.seconds) && <span className="mt-2 flex items-center gap-1.5 text-muted"><Icon name="timer" size={18}/>{step.minutes ?? 0} min {step.seconds ? `${step.seconds} s` : ''}</span>}</div>
        </li>)}</ol>
      </section>
    </div>
  </article>
}

function Timer({ initial, t, onDone }: { initial: number; t: Text; onDone: () => void }) {
  const [duration, setDuration] = useState(initial || 60)
  const [left, setLeft] = useState(initial || 60)
  const [deadline, setDeadline] = useState<number | null>(null)
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone }, [onDone])
  useEffect(() => {
    if (!deadline) return
    const tick = () => {
      const remain = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setLeft(remain)
      if (!remain) { setDeadline(null); done.current() }
    }
    const id = window.setInterval(tick, 250)
    return () => window.clearInterval(id)
  }, [deadline])
  const setPart = (min: number, sec: number) => { const total = min * 60 + sec; setDuration(total); setLeft(total) }
  return <section className={`${panel} mt-6 p-4 text-center sm:p-6`}>
    <h3 className="flex items-center justify-center gap-2 font-display text-xl font-semibold"><Icon name="timer"/>{t.timer}</h3>
    <div className="my-3 text-5xl font-semibold tracking-tight tabular-nums" role="timer">{Math.floor(left / 60).toString().padStart(2, '0')}:{(left % 60).toString().padStart(2, '0')}</div>
    {!initial && <div className="mx-auto mb-3 grid max-w-56 grid-cols-2 gap-2 text-sm">
      <label>{t.minutes}<input type="number" min={0} max={180} disabled={!!deadline} value={Math.floor(duration / 60)} onChange={e => setPart(Math.max(0, Math.min(180, Number(e.target.value) || 0)), duration % 60)} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-center"/></label>
      <label>{t.seconds}<input type="number" min={0} max={59} disabled={!!deadline} value={duration % 60} onChange={e => setPart(Math.floor(duration / 60), Math.max(0, Math.min(59, Number(e.target.value) || 0)))} className="mt-1 min-h-11 w-full rounded-xl border border-line bg-paper px-2 text-center"/></label>
    </div>}
    <div className="flex justify-center gap-2"><button disabled={!duration} onClick={() => { if (deadline) setDeadline(null); else { setLeft(left || duration); setDeadline(Date.now() + (left || duration) * 1000) } }} className={primary}><Icon name={deadline ? 'pause' : 'play_arrow'}/>{deadline ? t.pause : t.start}</button><button className={secondary} onClick={() => { setDeadline(null); setLeft(duration) }}><Icon name="restart_alt"/>{t.restart}</button></div>
  </section>
}

export function Cook({ recipe, t, lang, close, notify, notice, dismiss }: { recipe: Dish; t: Text; lang: Lang; close: () => void; notify: (n: Notice) => void; notice: Notice | null; dismiss: () => void }) {
  const [stepIndex, setStepIndex] = useState(0)
  const mainRef = useRef<HTMLElement>(null)
  const steps = recipe.steps ?? []
  const step = steps[stepIndex]
  useEffect(() => { window.scrollTo(0, 0); mainRef.current?.focus() }, [stepIndex])
  return <main tabIndex={-1} ref={mainRef} className="min-h-dvh bg-cream px-4 py-6 text-ink outline-none sm:px-8">
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center justify-between gap-3"><span className="font-display text-2xl font-bold tracking-[0.1em]">OLEA</span><button onClick={close} className={secondary}><Icon name="close"/>{t.close}</button></div>
      <p className={`${eyebrow} text-muted`}>{t.step} {stepIndex + 1} / {steps.length}</p>
      <h1 className={`${heading} my-3`}>{localized(recipe.title, recipe.titlePt, lang)}</h1>
      <progress className="h-3 w-full accent-olive" max={steps.length || 1} value={stepIndex + 1} aria-label={t.steps}/>
      {step && <><div className="mt-5 rounded-3xl border border-soft-line bg-sage p-5 font-display text-2xl leading-relaxed sm:p-8 sm:text-3xl"><RichText text={localized(step.text, step.textPt, lang)}/></div><Timer key={stepIndex} initial={(step.minutes ?? 0) * 60 + (step.seconds ?? 0)} t={t} onDone={() => notify({ title: t.timer, message: t.done })}/></>}
      <div className="mt-5 flex flex-wrap justify-between gap-3"><button disabled={stepIndex === 0} className={secondary} onClick={() => setStepIndex(i => i - 1)}><Icon name="arrow_back"/>{t.previous}</button><button className={primary} onClick={() => { if (stepIndex + 1 < steps.length) setStepIndex(i => i + 1); else close() }}>{stepIndex + 1 < steps.length ? t.next : t.finish}<Icon name={stepIndex + 1 < steps.length ? 'arrow_forward' : 'check'}/></button></div>
    </div>
    {notice && <Popup key={notice.title} notice={notice} t={t} close={dismiss}/>}
  </main>
}
