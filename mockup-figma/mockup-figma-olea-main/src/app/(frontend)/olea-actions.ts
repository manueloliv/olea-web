'use server'

import { auth, getWorkspace, loadPayload } from '@/lib/olea-server'
import { kinds, normalize, type Draft, type PantryId, type RecipeId } from '@/lib/olea'
import { canManage } from '@/collections/Olea'
import type { Recipe } from '@/payload-types'

type Result = { ok: true; slug?: string; id?: string } | { ok: false; error: 'auth' | 'invalid' | 'failed' }
const clean = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : ''
const bounded = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max

export async function workspaceData() { return getWorkspace() }

export async function uploadPhoto(form: FormData): Promise<Result> {
  const user = await auth.current()
  if (!user) return { ok: false, error: 'auth' }
  const file = form.get('photo')
  const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }
  if (!(file instanceof File) || !extensions[file.type] || !file.size || file.size > 5 * 1024 * 1024) return { ok: false, error: 'invalid' }
  try {
    const data = Buffer.from(await file.arrayBuffer())
    const mime = file.type
    const valid = (mime === 'image/jpeg' && data[0] === 255 && data[1] === 216 && data[2] === 255) ||
      (mime === 'image/png' && data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (mime === 'image/webp' && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') ||
      (mime === 'image/avif' && data.toString('ascii', 4, 12) === 'ftypavif')
    if (!valid) return { ok: false, error: 'invalid' }
    const doc = await (await loadPayload()).create({ collection: 'media', overrideAccess: false, user, data: { alt: clean(form.get('alt'), 140) || 'OLEA' }, file: { name: `${crypto.randomUUID()}.${extensions[mime]}`, size: file.size, mimetype: file.type, data } })
    return { ok: true, id: doc.id }
  } catch { return { ok: false, error: 'failed' } }
}

export async function saveDish(id: RecipeId | null, draft: Draft, photos: string[]): Promise<Result> {
  const user = await auth.current()
  if (!user) return { ok: false, error: 'auth' }
  try {
    if (!draft || !clean(draft.title, 140) || !clean(draft.description, 700) || !clean(draft.category, 140) ||
      !bounded(draft.time, 1, 1440) || !bounded(draft.servings, 1, 100) || !['easy', 'medium', 'advanced'].includes(draft.difficulty) ||
      !Array.isArray(photos) || photos.length > 5 || photos.some(id => typeof id !== 'string' || !id || id.length > 140) ||
      !Array.isArray(draft.ingredients) || !draft.ingredients.length || draft.ingredients.length > 60 ||
      !Array.isArray(draft.steps) || !draft.steps.length || draft.steps.length > 50) return { ok: false, error: 'invalid' }
    const video = clean(draft.video, 2000)
    if (video && !['http:', 'https:'].includes(new URL(video).protocol)) return { ok: false, error: 'invalid' }
    if (draft.ingredients.some(i => !clean(i?.name, 140) || !Array.isArray(i.allergens) || i.allergens.length > 20 ||
      (i.amount !== '' && (!Number.isFinite(Number(i.amount)) || Number(i.amount) < 0 || Number(i.amount) > 100000))) ||
      draft.steps.some(s => !clean(s?.text, 3500) || !bounded(s.minutes, 0, 180) || !bounded(s.seconds, 0, 59))) return { ok: false, error: 'invalid' }
    const payload = await loadPayload()
    const data: Pick<Recipe, 'title' | 'titlePt' | 'description' | 'descriptionPt' | 'category' | 'time' | 'servings' | 'difficulty' | 'video' | 'photos' | 'ingredients' | 'steps'> = {
      title: clean(draft.title, 140), titlePt: clean(draft.titlePt, 140), description: clean(draft.description, 700), descriptionPt: clean(draft.descriptionPt, 700),
      category: clean(draft.category, 140), time: draft.time, servings: draft.servings, difficulty: draft.difficulty, video,
      photos: [...new Set(photos)].map(image => ({ image })),
      ingredients: draft.ingredients.map(i => ({ name: clean(i.name, 140), namePt: clean(i.namePt, 140), item: clean(i.item, 140) || null, amount: i.amount === '' ? null : Number(i.amount), measure: clean(i.measure, 140) || null, allergens: i.allergens.map(a => clean(a, 140)).filter(Boolean) })),
      steps: draft.steps.map(s => ({ text: clean(s.text, 3500), textPt: clean(s.textPt, 3500), minutes: s.minutes, seconds: s.seconds })),
    }
    const slugBase = normalize(data.title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'receta'
    const recipe = id
      ? await payload.update({ collection: 'recipes', id, data, overrideAccess: false, user })
      : await payload.create({ collection: 'recipes', data: { ...data, slug: `${slugBase}-${crypto.randomUUID().slice(0, 8)}` }, overrideAccess: false, user })
    return { ok: true, slug: recipe.slug }
  } catch { return { ok: false, error: 'failed' } }
}

export async function setDishEnabled(id: RecipeId, enabled: boolean): Promise<Result> {
  const user = await auth.current()
  if (!user) return { ok: false, error: 'auth' }
  if (typeof id !== 'string' || typeof enabled !== 'boolean') return { ok: false, error: 'invalid' }
  try {
    const updated = await (await loadPayload()).update({ collection: 'recipes', id, overrideAccess: false, user, data: { enabled } })
    return { ok: true, slug: updated.slug }
  } catch { return { ok: false, error: 'failed' } }
}

export async function saveTerm(id: PantryId | null, input: { enabled: boolean } | { name: string; namePt?: string; kind: typeof kinds[number]; symbol?: string }): Promise<Result> {
  const user = await auth.current()
  if (!user || !canManage(user)) return { ok: false, error: 'auth' }
  try {
    const payload = await loadPayload()
    if (id && 'enabled' in input && typeof input.enabled === 'boolean') {
      await payload.update({ collection: 'pantry', id, overrideAccess: false, user, data: { enabled: input.enabled } })
    } else if (!id && 'name' in input && kinds.includes(input.kind) && clean(input.name, 100)) {
      await payload.create({ collection: 'pantry', overrideAccess: false, user, data: { name: clean(input.name, 100), namePt: clean(input.namePt, 100), kind: input.kind, symbol: clean(input.symbol, 24) } })
    } else return { ok: false, error: 'invalid' }
    return { ok: true }
  } catch { return { ok: false, error: 'failed' } }
}
