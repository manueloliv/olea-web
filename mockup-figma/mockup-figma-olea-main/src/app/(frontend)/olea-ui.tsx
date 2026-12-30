'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { localized, type Dish, type Lang, type Term, type Text } from '@/lib/olea'
import { glyphs, type IconName } from './olea-icons'

export const field = 'min-h-11 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-muted'
export const panel = 'rounded-[22px] border border-soft-line bg-paper'
const control = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 border text-center text-sm leading-snug font-semibold transition-colors focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-55'
const neutral = 'border-line bg-paper text-ink enabled:hover:border-ink enabled:hover:bg-sage enabled:active:bg-beige'
const action = 'border-transparent bg-clay text-on-clay enabled:hover:bg-clay-hover enabled:active:bg-clay-hover'
const quiet = 'border-transparent text-ink enabled:hover:bg-sage enabled:active:bg-beige'
const warning = 'border-soft-line bg-paper text-accent enabled:hover:border-accent enabled:hover:bg-rose enabled:active:bg-rose'
export const secondary = `${control} ${neutral} rounded-xl px-4 py-2`
export const primary = `${control} ${action} rounded-xl px-4 py-2`
export const tertiary = `${control} ${quiet} rounded-xl px-3 py-2`
export const navControl = 'min-h-12 cursor-pointer rounded-xl border border-transparent text-sm leading-snug font-medium transition-colors hover:bg-sage active:bg-beige aria-[current=page]:border-soft-line aria-[current=page]:bg-sage aria-[current=page]:font-semibold'
export const filterControl = `${control} ${neutral} shrink-0 whitespace-nowrap rounded-full px-3.5 aria-pressed:border-olive aria-pressed:bg-olive aria-pressed:text-on-olive enabled:aria-pressed:hover:border-olive enabled:aria-pressed:hover:bg-olive`
export const label = 'grid min-w-0 gap-2 text-sm font-semibold'
export const eyebrow = 'text-xs font-semibold tracking-[0.19em] uppercase'
export const heading = 'font-display text-3xl font-semibold tracking-[-0.035em] sm:text-[2.6rem] leading-[1.12]'
export const termName = (term: Term | string | null | undefined, lang: Lang) => typeof term === 'object' && term ? localized(term.name, term.namePt, lang) : ''
const validCategorySymbols = ['local_cafe', 'lunch_dining', 'nightlight', 'eco', 'cake', 'more_horiz', 'restaurant'] as const
export const categoryIcon = (term: Term) => validCategorySymbols.find(symbol => symbol === term.symbol) ?? 'restaurant'

export function Icon({ name, filled = false, size = 20, className = '' }: { name: IconName; filled?: boolean; size?: number; className?: string }) {
  const glyph = filled && name === 'favorite' ? 'favorite_filled' : name
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox={glyph === 'favorite_filled' ? '0 0 24 24' : '0 -960 960 960'} fill="currentColor" className={`shrink-0 ${className}`}><path d={glyphs[glyph]}/></svg>
}

export function IconButton({ icon, text, filled, tone = 'neutral', shape = 'square', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; text: string; filled?: boolean; tone?: 'neutral' | 'primary' | 'quiet' | 'warning' | 'favorite'; shape?: 'square' | 'circle' }) {
  const appearance = { neutral, primary: action, quiet, warning, favorite: `${neutral} aria-pressed:border-accent aria-pressed:bg-rose aria-pressed:text-accent enabled:aria-pressed:hover:border-accent enabled:aria-pressed:hover:bg-rose` }[tone]
  return <button type="button" {...props} aria-label={text} title={text} className={`${control} ${appearance} size-11 shrink-0 p-0 ${shape === 'circle' ? 'rounded-full' : 'rounded-xl'} ${className}`}><Icon name={icon} filled={filled} /></button>
}

export function BackButton({ text, onClick, className = '' }: { text: string; onClick: () => void; className?: string }) {
  return <button type="button" onClick={onClick} className={`${tertiary} ${className}`}><Icon name="arrow_back" size={22}/>{text}</button>
}

export function Branch({ className = '' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 80 80" className={className} fill="none">
    <path d="M12 70c25-16 39-39 55-61M34 49c-13 .5-22-6-22-20 12 2 22 8 22 20Zm11-12c-8-8-9-16-4-26 9 8 11 17 4 26Zm5-6c10-6 18-6 26-1-6 9-18 12-26 1ZM31 53c12-7 20-7 31-1-7 10-22 10-31 1ZM59 19C57 10 62 5 73 3c-1 9-5 15-14 16Z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"/>
    <ellipse cx="18" cy="56" rx="4.5" ry="6" fill="currentColor" transform="rotate(-28 18 56)"/>
    <ellipse cx="45" cy="65" rx="4.5" ry="6" fill="currentColor" transform="rotate(52 45 65)"/>
  </svg>
}

export function Photo({ photo, sizes, className = '', priority }: { photo?: Dish['photos'][number]; sizes: string; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState('')
  return <div className={`relative isolate overflow-hidden bg-sage ${className}`}>
    {photo && failed !== photo.url ? <Image src={photo.url} alt={photo.alt} fill sizes={sizes} className="object-cover" priority={priority} onError={() => setFailed(photo.url)} /> :
      <div className="absolute inset-0 grid place-items-center text-muted"><Branch className="w-[28%] max-w-24" /></div>}
  </div>
}

export function Meta({ recipe, t }: { recipe: Dish; t: Text }) {
  return <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted"><span className="inline-flex items-center gap-1.5"><Icon name="schedule" size={16}/>{recipe.time} min</span><span className="inline-flex items-center gap-1.5"><Icon name="signal_cellular_alt" size={16}/>{t[recipe.difficulty]}</span></span>
}

export function Card({ recipe, lang, t, saved, onSave, onOpen }: { recipe: Dish; lang: Lang; t: Text; saved: boolean; onSave: () => void; onOpen: () => void }) {
  const title = localized(recipe.title, recipe.titlePt, lang)
  const cat = termName(recipe.category, lang)
  return <article className={`${panel} relative shadow-[0_2px_4px_#29281b0a] transition hover:border-line`}>
    <button type="button" onClick={onOpen} className="group grid h-full w-full cursor-pointer grid-cols-[30%_1fr] overflow-hidden rounded-[21px] text-left md:block">
      <Photo photo={recipe.photos[0]} sizes="(min-width: 1300px) 340px, (min-width: 768px) 290px, 120px" className="h-full min-h-32 md:aspect-[1.72] md:h-auto"/>
      <div className="min-w-0 py-3 pr-11 pl-3 md:p-4">
        {cat && <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cat === 'Cenas' || cat === 'Jantares' ? 'bg-rose' : 'bg-sage'}`}>{cat}</span>}
        <h3 className="mt-1.5 font-display text-lg leading-[1.23] font-semibold tracking-[-0.026em] group-hover:underline group-hover:underline-offset-4 md:text-[23px]">{title}</h3>
        <p className="mt-2 hidden text-sm leading-relaxed text-muted md:line-clamp-2 md:min-h-10">{localized(recipe.description, recipe.descriptionPt, lang)}</p>
        <div className="mt-2 md:mt-3 md:border-t md:border-soft-line md:pt-3"><Meta recipe={recipe} t={t}/></div>
      </div>
    </button>
    <IconButton icon="favorite" tone="favorite" shape="circle" text={`${t.favorites}: ${title}`} aria-pressed={saved} filled={saved} onClick={onSave} className="absolute top-1.5 right-1.5 shadow-sm md:top-2.5 md:right-2.5"/>
  </article>
}

export type Notice = { title: string; message?: string; link?: string; confirm?: () => Promise<void>; action?: string }
export function Popup({ notice, t, close }: { notice: Notice; t: Text; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { const el = ref.current; el?.showModal(); return () => el?.close() }, [])
  return <dialog ref={ref} aria-labelledby="popup-title" onCancel={e => { e.preventDefault(); if (!busy) close() }} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(92vw,430px)] rounded-3xl border border-soft-line bg-paper p-6 text-ink shadow-xl backdrop:bg-black/55">
    <h2 id="popup-title" className="font-display text-2xl font-semibold">{notice.title}</h2>
    {notice.message && <p className="mt-3 text-sm leading-relaxed text-muted">{notice.message}</p>}
    {notice.link && <input value={notice.link} readOnly aria-label={t.share} onFocus={e => e.target.select()} className={`${field} mt-3`}/>}
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      {notice.confirm && <button autoFocus onClick={close} disabled={busy} className={secondary}>{t.cancel}</button>}
      <button autoFocus={!notice.confirm} disabled={busy} className={primary} onClick={async () => {
        if (!notice.confirm) return close()
        setBusy(true)
        try { await notice.confirm() } finally { setBusy(false) }
      }}>{notice.action ?? t.ok}</button>
    </div>
  </dialog>
}

export function RichText({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*|~~[^~]+~~|_[^_]+_)/g).map((chunk, i) => {
    if (chunk.startsWith('**') && chunk.endsWith('**') && chunk.length > 4) return <strong key={i}>{chunk.slice(2, -2)}</strong>
    if (chunk.startsWith('~~') && chunk.endsWith('~~') && chunk.length > 4) return <s key={i}>{chunk.slice(2, -2)}</s>
    if (chunk.startsWith('_') && chunk.endsWith('_') && chunk.length > 2) return <em key={i}>{chunk.slice(1, -1)}</em>
    return chunk
  })}</>
}

export function Empty({ icon = 'search_off', title, children }: { icon?: IconName; title: string; children?: ReactNode }) {
  return <section className={`${panel} grid justify-items-center gap-3 px-5 py-12 text-center`}><span className="grid size-12 place-items-center rounded-full bg-sage"><Icon name={icon}/></span><h2 className="font-display text-2xl font-semibold">{title}</h2>{children}</section>
}
