import 'server-only'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import { cookies } from 'next/headers'
import type { Recipe, User } from '@/payload-types'
import type { Dish, Workspace } from './olea'
import { idOf } from './olea'
import { canManage } from '@/collections/Olea'

export const loadPayload = () => getPayload({ config })
const cookieName = 'app-session'
export const sessionSeconds = 60 * 60 * 24 * 14

function createAppAuth(collection: 'users') {
  return {
    async current() {
      const token = (await cookies()).get(cookieName)?.value
      if (!token) return null
      const { user } = await (await loadPayload()).auth({ headers: new Headers({ Authorization: `JWT ${token}` }) })
      return user?.collection === collection ? user : null
    },
    async login(email: string, password: string) {
      const { token } = await (await loadPayload()).login({ collection, data: { email, password }, overrideAccess: false })
      if (!token) throw new Error('Session unavailable')
      ;(await cookies()).set(cookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: sessionSeconds })
    },
    async logout() { (await cookies()).delete(cookieName) },
  }
}
export const auth = createAppAuth('users')

export function mapDish(recipe: Recipe, user?: (User & { collection: 'users' }) | null): Dish {
  const { owner, photos, createdAt, updatedAt, ...fields } = recipe
  return {
    ...fields,
    editable: !!user && (canManage(user) || idOf(owner) === String(user.id)),
    photos: (photos ?? []).flatMap(({ image }) => typeof image === 'object' && image.url ? [{ id: image.id, url: image.url, alt: image.alt }] : []),
  }
}

export const getCatalog = unstable_cache(async () => {
  const payload = await loadPayload()
  const [recipes, pantry] = await Promise.all([
    payload.find({ collection: 'recipes', overrideAccess: false, depth: 2, limit: 0, pagination: false, sort: ['-featured', 'createdAt'] }),
    payload.find({ collection: 'pantry', overrideAccess: false, depth: 0, limit: 0, pagination: false, sort: 'createdAt' }),
  ])
  return { dishes: recipes.docs.map(r => mapDish(r)), terms: pantry.docs }
}, ['olea-catalog-v2'], { tags: ['olea-catalog'] })

export async function getWorkspace(): Promise<Workspace> {
  const user = await auth.current()
  if (!user) return { session: null, archived: [], owned: [], terms: [] }
  const payload = await loadPayload()
  const admin = canManage(user)
  const [archived, owned, terms] = await Promise.all([
    payload.find({ collection: 'recipes', user, overrideAccess: false, depth: 2, pagination: false, where: { enabled: { equals: false } } }),
    payload.find({ collection: 'recipes', user, overrideAccess: false, depth: 2, pagination: false, where: admin ? { enabled: { equals: true } } : { and: [{ enabled: { equals: true } }, { owner: { equals: user.id } }] } }),
    admin ? payload.find({ collection: 'pantry', user, overrideAccess: false, depth: 0, pagination: false, sort: 'createdAt' }).then(res => res.docs) : Promise.resolve([]),
  ])
  return { session: { id: user.id, admin, name: user.name || user.email }, archived: archived.docs.map(r => mapDish(r, user)), owned: owned.docs.map(r => mapDish(r, user)), terms }
}
