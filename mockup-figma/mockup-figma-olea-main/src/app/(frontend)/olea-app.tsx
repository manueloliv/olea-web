'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { copy, idOf, localized, normalize, type Dish, type Lang, type Term, type Workspace } from '@/lib/olea'
import { setDishEnabled, workspaceData } from './olea-actions'
import { Branch, Card, Empty, Icon, IconButton, Meta, Photo, Popup, categoryIcon, eyebrow, field, filterControl, heading, label, navControl, panel, primary, secondary, termName, type Notice } from './olea-ui'
import { Cook, Detail } from './olea-recipe'
import { Administration, Editor, Profile } from './olea-edit'

const blank: Workspace = { session: null, archived: [], terms: [], owned: [] }
const readHash = () => window.location.hash.slice(1) || 'home'
const navItems = [['home', 'home'], ['search', 'search'], ['favorites', 'favorite'], ['profile', 'person']] as const

export default function OleaApp({ dishes, terms }: { dishes: Dish[]; terms: Term[] }) {
  const router = useRouter()
  const [view, setView] = useState('home')
  const [lang, setLang] = useState<Lang>('es')
  const [dark, setDark] = useState(false)
  const [saved, setSaved] = useState<string[]>([])
  const [workspace, setWorkspace] = useState(blank)
  const [ready, setReady] = useState(false)
  const [offline, setOffline] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [homeQuery, setHomeQuery] = useState('')
  const [homeCategory, setHomeCategory] = useState('')
  const [query, setQuery] = useState('')
  const [ingredient, setIngredient] = useState('')
  const [category, setCategory] = useState('')
  const [maxTime, setMaxTime] = useState('')
  const [changes, setChanges] = useState<Record<string, boolean>>({})
  const t = copy[lang]
  const [page, slug] = view.split('/')
  const session = workspace.session

  const sync = async () => {
    const result = await workspaceData()
    setWorkspace(result)
    return result
  }
  useEffect(() => {
    const navigate = () => setView(readHash())
    const connectivity = () => setOffline(!navigator.onLine)
    navigate()
    connectivity()
    window.addEventListener('hashchange', navigate)
    window.addEventListener('online', connectivity)
    window.addEventListener('offline', connectivity)
    try {
      setLang(localStorage.getItem('olea-language') === 'pt' ? 'pt' : 'es')
      setDark(localStorage.getItem('olea-dark') === 'true')
      const value: unknown = JSON.parse(localStorage.getItem('olea-favorites') || '[]')
      if (Array.isArray(value)) setSaved(value.filter((id): id is string => typeof id === 'string'))
    } catch { /* browser storage can be blocked */ }
    sync().catch(() => {}).finally(() => setReady(true))
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/olea-offline.js').then(async () => {
        const reg = await navigator.serviceWorker.ready
        const assets = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel="stylesheet"]')].map(node => node instanceof HTMLScriptElement ? node.src : node.href)
        const images = [...document.images].flatMap(img => [img.currentSrc || img.src, ...img.srcset.split(',').map(src => src.trim().split(/\s/)[0])]).filter(Boolean)
        reg.active?.postMessage({ type: 'warm', assets: [...assets, ...images] })
      }).catch(() => {})
    }
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('online', connectivity)
      window.removeEventListener('offline', connectivity)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.documentElement.lang = lang
  }, [dark, lang])
  useEffect(() => { window.scrollTo(0, 0) }, [view])

  function go(next: string) {
    setView(next)
    if (readHash() !== next) window.location.hash = next === 'home' ? '' : next
  }
  function preference(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* continue without persistence */ } }
  function changeLanguage() { const next = lang === 'es' ? 'pt' : 'es'; setLang(next); preference('olea-language', next) }
  function changeTheme() { setDark(!dark); preference('olea-dark', String(!dark)) }
  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(item => item !== id) : [...saved, id]
    setSaved(next)
    preference('olea-favorites', JSON.stringify(next))
  }

  const editableMap = new Map([...workspace.owned, ...workspace.archived].map(d => [d.id, d]))
  const active = [...new Map([...dishes, ...workspace.owned].map(d => [d.id, editableMap.get(d.id) ?? d])).values()]
    .filter(d => (changes[d.id] ?? d.enabled) && !workspace.archived.some(item => item.id === d.id))
  const categories = terms.filter(item => item.kind === 'category' && item.enabled)
  const feature = active.find(d => d.featured)
  const current = [...active, ...workspace.archived].find(d => d.slug === slug)
  const byCategory = (recipe: Dish, value: string) => !value || idOf(recipe.category) === value
  const match = (q: string, list: string[]) => normalize(q).trim().split(/\s+/).every(word => normalize(list.join(' ')).includes(word))
  const titles = (d: Dish) => [d.title, d.titlePt ?? '']
  const names = (d: Dish) => (d.ingredients ?? []).flatMap(i => [i.name, i.namePt ?? ''])
  const mainResults = active.filter(d => byCategory(d, homeCategory) && match(homeQuery, [...titles(d), ...names(d)]))
  const advanced = active.filter(d => match(query, titles(d)) && match(ingredient, names(d)) && byCategory(d, category) && (!maxTime || d.time <= Number(maxTime)))
  const refetch = async () => { await sync(); router.refresh() }

  function create() {
    if (session) go('new')
    else {
      go('profile')
      setNotice({ title: t.signInNeeded, message: t.accountBody })
    }
  }

  function setEnabled(dish: Dish, enabled: boolean) {
    setNotice({ title: enabled ? t.restore : t.disable, message: enabled ? t.restoreBody : t.disableBody, action: enabled ? t.restore : t.disable, confirm: async () => {
      try {
        const result = await setDishEnabled(dish.id, enabled)
        if (!result.ok) return setNotice({ title: t.error })
        const fresh = await sync()
        if (enabled && !fresh.owned.some(item => item.id === dish.id)) router.refresh()
        setChanges(values => ({ ...values, [dish.id]: enabled }))
        router.refresh()
        go(enabled && result.slug ? `recipe/${result.slug}` : 'archive')
        setNotice({ title: enabled ? t.enabled : t.disabled })
      } catch { setNotice({ title: t.error }) }
    } })
  }

  function submitSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setQuery('')
    setIngredient(homeQuery)
    setCategory(homeCategory)
    setHomeQuery('')
    setIngredient('')
    setQuery(homeQuery)
    go('search')
  }

  const grid = (results: Dish[], empty: string = t.empty) => results.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
    {results.map(d => <Card key={d.id} recipe={d} lang={lang} t={t} saved={saved.includes(d.id)} onSave={() => toggleSaved(d.id)} onOpen={() => go(`recipe/${d.slug}`)}/>)}
  </div> : <Empty icon={page === 'favorites' ? 'favorite' : undefined} title={empty}><p className="text-sm text-muted">{t.emptyBody}</p><button className={secondary} onClick={() => { setHomeQuery(''); setHomeCategory(''); setQuery(''); setIngredient(''); setCategory(''); setMaxTime(''); go('home') }}>{t.reset}</button></Empty>

  if (page === 'cook' && current?.enabled) return <Cook recipe={current} t={t} lang={lang} close={() => go(`recipe/${current.slug}`)} notify={setNotice} notice={notice} dismiss={() => setNotice(null)}/>

  const listTitle = page === 'favorites' ? t.favorites : page === 'search' ? t.search : page === 'archive' ? t.archive : page === 'admin' ? t.admin : page === 'profile' ? t.profile : t.collection
  return <div className="min-h-dvh bg-cream text-ink">
    <aside className="print:hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[228px] lg:flex-col lg:border-r lg:border-soft-line lg:bg-paper xl:w-[244px]">
      <div className="hidden px-5 pt-7 pb-8 lg:block xl:px-6">
        <button onClick={() => go('home')} className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-left"><span className="grid size-12 place-items-center rounded-[15px] bg-sage"><Branch className="size-8"/></span><span className="font-display text-[31px] leading-none font-bold tracking-[0.075em]">OLEA</span></button>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.brand}</p>
      </div>
      <nav aria-label={t.menu} className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 gap-1 border-t border-soft-line bg-paper px-2 pt-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-[0_-4px_24px_#3d2c1510] lg:static lg:block lg:space-y-1 lg:border-0 lg:px-4 lg:pt-0 lg:pb-0 lg:shadow-none">
        <p className={`hidden px-3.5 pb-2 text-muted lg:block ${eyebrow}`}>{t.collection}</p>
        {navItems.map(([key, icon]) => {
          const selected = page === key || (key === 'home' && ['recipe', 'edit', 'new'].includes(page)) || (key === 'profile' && page === 'admin')
          return <button key={key} onClick={() => go(key)} aria-current={selected ? 'page' : undefined} className={`${navControl} flex w-full flex-col items-center justify-center gap-1 px-1 py-1.5 lg:flex-row lg:justify-start lg:gap-3 lg:px-3`}><Icon name={icon}/><span>{t[key]}</span></button>
        })}
        <button onClick={() => go('archive')} aria-current={page === 'archive' ? 'page' : undefined} className={`${navControl} hidden w-full items-center gap-3 px-3 py-2 text-left lg:flex`}><Icon name="inventory_2"/>{t.archive}</button>
      </nav>
      <div className="mt-auto hidden border-t border-soft-line px-5 py-5 lg:block">
        <button onClick={create} className={`${primary} w-full`}><Icon name="add"/>{t.new}</button>
      </div>
    </aside>
    <div className="lg:ml-[228px] xl:ml-[244px] print:ml-0">
      <header className="border-b border-soft-line/75 bg-cream print:hidden">
        <div className="mx-auto flex h-[67px] max-w-[1450px] items-center justify-between gap-3 px-4 sm:px-7 lg:px-9 xl:px-10">
          <button onClick={() => go('home')} className="flex min-h-11 cursor-pointer items-center gap-2 lg:hidden"><span className="grid size-10 place-items-center rounded-xl bg-sage"><Branch className="size-7"/></span><span className="font-display text-2xl font-bold tracking-[0.08em]">OLEA</span></button>
          <p className="hidden text-sm font-medium text-muted lg:block">{listTitle}</p>
          <div className="flex items-center gap-2">
            <button className={secondary} onClick={changeLanguage} aria-label={`${t.language}: ${lang === 'es' ? 'Español' : 'Português'}`}><Icon name="language" size={18}/>{lang.toUpperCase()}</button>
            <IconButton icon={dark ? 'light_mode' : 'dark_mode'} text={t.theme} aria-pressed={dark} onClick={changeTheme}/>
            <IconButton icon="add" tone="primary" text={t.new} onClick={create} className="lg:hidden"/>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1450px] px-4 pt-6 pb-24 sm:px-7 sm:pt-8 lg:px-9 lg:pb-12 xl:px-10 print:p-0">
        {offline && <p role="status" className="mb-4 rounded-xl border border-soft-line bg-beige p-3 text-sm print:hidden">{t.offline}</p>}
        {page === 'home' && <>
          <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(250px,340px)] lg:items-end lg:gap-6">
            <div>
              <p className={`${eyebrow} mb-2 text-muted`}>{t.welcome}</p>
              <h1 className="font-display text-[2.55rem] leading-[1.08] font-semibold tracking-[-0.052em] sm:text-[3.35rem]">{t.headline}</h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{t.intro}</p>
            </div>
            <form role="search" onSubmit={submitSearch} className="relative mb-0.5">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"/>
              <input aria-label={t.placeholder} placeholder={t.placeholder} type="search" value={homeQuery} onChange={e => setHomeQuery(e.target.value)} className={`${field} min-h-12 rounded-full pl-11`}/>
            </form>
          </div>
          {feature && !homeQuery && <section aria-label={t.featured} className="relative grid overflow-hidden rounded-[25px] border border-soft-line bg-sage md:grid-cols-[1.03fr_1fr]">
            <div className="relative isolate px-5 py-6 sm:px-8 lg:px-9 lg:py-8">
              <Branch className="pointer-events-none absolute right-4 bottom-3 -z-10 size-36 -rotate-12 text-muted opacity-15 md:right-0 lg:right-3 lg:size-44"/>
              <span className={`${eyebrow} inline-flex items-center gap-2 text-muted`}><span aria-hidden="true" className="h-px w-5 bg-current"/>{t.featured}</span>
              <h2 className="mt-3 max-w-[410px] font-display text-[2.05rem] leading-[1.1] font-semibold tracking-[-0.044em] sm:text-[2.65rem] xl:text-[3.15rem]">{localized(feature.title, feature.titlePt, lang)}</h2>
              <p className="mt-2 max-w-[350px] text-sm leading-relaxed text-muted">{localized(feature.description, feature.descriptionPt, lang)}</p>
              <div className="mt-3"><Meta recipe={feature} t={t}/></div>
              <button className={`${primary} mt-4`} onClick={() => go(`recipe/${feature.slug}`)}>{t.see}<Icon name="arrow_forward"/></button>
            </div>
            <Photo priority photo={feature.photos[0]} sizes="(min-width: 1300px) 560px, (min-width: 768px) 46vw, 92vw" className="row-start-1 aspect-[2] md:col-start-2 md:aspect-auto [&_img]:object-[70%_52%]"/>
          </section>}
          <section className="mt-7 sm:mt-8">
            <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
              <h2 className="font-display text-[2rem] leading-tight font-semibold tracking-[-0.035em] sm:text-[2.45rem]">{t.recipes}</h2>
              <span aria-live="polite" className="pb-0.5 text-sm text-muted">{mainResults.length} {mainResults.length === 1 ? t.recipe : t.count}</span>
            </div>
            <div className="mb-5 flex max-w-full gap-2 overflow-x-auto py-1 pl-1 lg:gap-1.5 xl:gap-2.5" role="group" aria-label={t.categories}>
              {[{ id: '', text: t.all, symbol: 'grid_view' as const }, ...categories.map(c => ({ id: c.id, text: termName(c, lang), symbol: categoryIcon(c) }))].map(item => <button key={item.id} onClick={() => setHomeCategory(item.id)} aria-pressed={homeCategory === item.id} className={filterControl}><Icon name={item.symbol} size={18}/>{item.text}</button>)}
            </div>
            {grid([...mainResults.filter(d => !d.featured), ...mainResults.filter(d => d.featured)])}
          </section>
        </>}
        {page === 'search' && <>
          <h1 className={`${heading} mb-5`}>{t.search}</h1>
          <form role="search" onSubmit={e => e.preventDefault()} className={`${panel} mb-6 grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4`}>
            <label className={label}>{t.name}<input className={field} type="search" value={query} onChange={e => setQuery(e.target.value)}/></label>
            <label className={label}>{t.ingredient}<input className={field} type="search" value={ingredient} onChange={e => setIngredient(e.target.value)}/></label>
            <label className={label}>{t.category}<select className={field} value={category} onChange={e => setCategory(e.target.value)}><option value="">{t.all}</option>{categories.map(c => <option key={c.id} value={c.id}>{termName(c, lang)}</option>)}</select></label>
            <label className={label}>{t.maxTime}<input className={field} type="number" min={1} max={1440} value={maxTime} onChange={e => setMaxTime(e.target.value)}/></label>
          </form>
          <p aria-live="polite" className="mb-3 text-sm text-muted">{advanced.length} {advanced.length === 1 ? t.recipe : t.count}</p>{grid(advanced)}
        </>}
        {page === 'favorites' && <><h1 className={`${heading} mb-5`}>{t.favorites}</h1>{grid(active.filter(d => saved.includes(d.id)), t.noFavorites)}</>}
        {page === 'archive' && <>
          <h1 className={heading}>{t.archive}</h1><p className="mt-2 mb-6 text-sm text-muted">{t.archiveBody}</p>
          {!session ? <Empty icon="inventory_2" title={ready ? t.signInNeeded : t.archive}><button className={primary} onClick={() => go('profile')}>{t.profile}</button></Empty> :
            workspace.archived.length ? <div className="grid gap-3">{workspace.archived.map(d => <article key={d.id} className={`${panel} flex flex-wrap items-center gap-3 p-3`}>
              <Photo photo={d.photos[0]} sizes="100px" className="h-16 w-20 shrink-0 rounded-xl"/>
              <button className="min-h-11 min-w-0 flex-1 cursor-pointer text-left font-display text-lg font-semibold hover:underline" onClick={() => go(`recipe/${d.slug}`)}>{localized(d.title, d.titlePt, lang)}</button>
              <button className={secondary} onClick={() => setEnabled(d, true)}><Icon name="settings_backup_restore"/>{t.restore}</button>
            </article>)}</div> : <Empty icon="inventory_2" title={t.noArchive}/>}
        </>}
        {page === 'recipe' && (current ? <Detail key={current.id} recipe={current} t={t} lang={lang} saved={saved.includes(current.id)} toggleSaved={() => toggleSaved(current.id)} back={() => go(current.enabled ? 'home' : 'archive')} edit={() => go(`edit/${current.slug}`)} cook={() => go(`cook/${current.slug}`)} toggleEnabled={() => setEnabled(current, !current.enabled)} notify={setNotice}/> : <Empty title={t.empty}><button onClick={() => go('home')} className={secondary}>{t.back}</button></Empty>)}
        {(page === 'new' || page === 'edit') && (session && (page === 'new' || current?.editable) ? <Editor key={current?.id ?? 'new'} original={page === 'edit' ? current : undefined} terms={terms} t={t} lang={lang} back={() => go(current ? `recipe/${current.slug}` : 'home')} onSaved={async slug => { await refetch(); go(`recipe/${slug}`); setNotice({ title: t.saved }) }}/> : <Empty title={session ? t.restricted : t.signInNeeded}><button className={secondary} onClick={() => go('profile')}>{t.profile}</button></Empty>)}
        {page === 'profile' && <Profile t={t} lang={lang} dark={dark} changeLanguage={changeLanguage} changeTheme={changeTheme} session={session} onSession={refetch} notify={setNotice} go={go}/>}
        {page === 'admin' && (session?.admin ? <Administration t={t} lang={lang} terms={workspace.terms} notify={setNotice} refresh={refetch} openArchive={() => go('archive')}/> : <Empty icon="lock" title={t.restricted}/>)}
        {!['home', 'search', 'favorites', 'archive', 'recipe', 'new', 'edit', 'profile', 'admin'].includes(page) && <Empty title={t.empty}><button onClick={() => go('home')} className={secondary}>{t.back}</button></Empty>}
      </main>
    </div>
    {notice && <Popup key={notice.title + (notice.message ?? '')} notice={notice} t={t} close={() => setNotice(null)}/>}
  </div>
}
