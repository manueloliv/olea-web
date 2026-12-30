import { revalidateTag } from 'next/cache'
import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'

export const canManage = (user: unknown) => {
  if (!user || typeof user !== 'object') return false
  const { collection, role } = user as { collection?: string; role?: string }
  return collection === 'admins' || (collection === 'users' && role === 'admin')
}
const manage: Access = ({ req }) => canManage(req.user)
const roleAccess: FieldAccess = ({ req }) => req.user?.collection === 'admins'
const own: Access = ({ req }) => req.user?.collection === 'admins' || (req.user?.collection === 'users' ? { id: { equals: req.user.id } } : false)
const member: Access = ({ req }) => req.user?.collection === 'users' || req.user?.collection === 'admins'
const active: Access = ({ req }) => canManage(req.user) || { enabled: { equals: true } }
const never: Access = () => false

export function refreshCatalog(...slugs: unknown[]) {
  try {
    revalidateTag('olea-catalog', { expire: 0 })
    for (const slug of slugs) if (typeof slug === 'string') revalidateTag(`olea-recipe:${slug}`, { expire: 0 })
  } catch (error) {
    // CLI operations run outside Next's request context.
    if (!(error instanceof Error) || !error.message.includes('static generation store')) throw error
  }
}

export const Users: CollectionConfig = {
  slug: 'users',
  auth: { tokenExpiration: 60 * 60 * 24 * 14, maxLoginAttempts: 8 },
  access: { create: () => true, read: own, update: own, delete: never, admin: () => false },
  fields: [
    { name: 'name', type: 'text', maxLength: 100 },
    { name: 'role', type: 'select', options: ['member', 'admin'], defaultValue: 'member', required: true, saveToJWT: true, access: { create: roleAccess, update: roleAccess } },
  ],
}

export const Pantry: CollectionConfig = {
  slug: 'pantry',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'enabled'] },
  access: { read: active, create: manage, update: manage, delete: never },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    { name: 'namePt', type: 'text', maxLength: 100 },
    { name: 'kind', type: 'select', options: ['category', 'ingredient', 'measure', 'allergen'], required: true, index: true },
    { name: 'symbol', type: 'text', maxLength: 24 },
    { name: 'enabled', type: 'checkbox', defaultValue: true, index: true },
  ],
  hooks: { afterChange: [({ doc }) => { refreshCatalog(); return doc }], afterDelete: [({ doc }) => { refreshCatalog(); return doc }] },
}

const recipeWrite: Access = ({ req }) => canManage(req.user) || (req.user?.collection === 'users' ? { owner: { equals: req.user.id } } : false)
const recipeRead: Access = ({ req }) => {
  if (canManage(req.user)) return true
  const conditions: Where[] = [{ enabled: { equals: true } }]
  if (req.user?.collection === 'users') conditions.push({ owner: { equals: req.user.id } })
  return { or: conditions }
}
const idOf = (value: unknown) => value && typeof value === 'object' && 'id' in value ? value.id : value
export const Recipes: CollectionConfig = {
  slug: 'recipes',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'category', 'time', 'enabled'] },
  access: { read: recipeRead, create: member, update: recipeWrite, delete: never },
  hooks: {
    beforeValidate: [async ({ data, req, operation, originalDoc }) => {
      if (!data) return data
      if (operation === 'create' && req.user?.collection === 'users') data.owner = req.user.id
      const links: [unknown, unknown, string][] = [[data.category, originalDoc?.category, 'category']]
      if (Array.isArray(data.ingredients)) for (const row of data.ingredients) {
        links.push([row.item, originalDoc?.ingredients?.find((r: { item: unknown }) => idOf(r.item) === idOf(row.item))?.item, 'ingredient'])
        links.push([row.measure, originalDoc?.ingredients?.find((r: { measure: unknown }) => idOf(r.measure) === idOf(row.measure))?.measure, 'measure'])
        for (const allergy of row.allergens ?? []) links.push([allergy, originalDoc?.ingredients?.flatMap((r: { allergens?: unknown[] }) => r.allergens ?? []).find((r: unknown) => idOf(r) === idOf(allergy)), 'allergen'])
      }
      for (const [value, previous, kind] of links) {
        const id = idOf(value)
        if (id == null || id === idOf(previous) || (typeof id !== 'number' && typeof id !== 'string')) continue
        const term = await req.payload.findByID({ collection: 'pantry', id, req, user: req.user, depth: 0, overrideAccess: false, disableErrors: true })
        if (!term || term.kind !== kind || !term.enabled) throw new Error('Selecciona una opción habilitada del catálogo correspondiente.')
      }
      return data
    }],
    afterChange: [({ doc, previousDoc }) => { refreshCatalog(doc.slug, previousDoc?.slug); return doc }],
    afterDelete: [({ doc }) => { refreshCatalog(doc.slug); return doc }],
  },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 140 },
    { name: 'slug', type: 'slug', useAsSlug: 'title' },
    { name: 'titlePt', type: 'text', maxLength: 140 },
    { name: 'description', type: 'textarea', required: true, maxLength: 700 },
    { name: 'descriptionPt', type: 'textarea', maxLength: 700 },
    { name: 'category', type: 'relationship', relationTo: 'pantry', filterOptions: { kind: { equals: 'category' } }, required: true, index: true },
    { name: 'owner', type: 'relationship', relationTo: 'users', index: true, access: { update: roleAccess } },
    { name: 'time', type: 'number', min: 1, max: 1440, required: true },
    { name: 'servings', type: 'number', min: 1, max: 100, required: true, defaultValue: 2 },
    { name: 'difficulty', type: 'select', options: ['easy', 'medium', 'advanced'], defaultValue: 'easy', required: true },
    { name: 'enabled', type: 'checkbox', defaultValue: true, index: true },
    { name: 'featured', type: 'checkbox', defaultValue: false, access: { create: roleAccess, update: roleAccess } },
    { name: 'photos', type: 'array', maxRows: 5, fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }] },
    { name: 'video', type: 'text', validate: (value: unknown) => !value || (typeof value === 'string' && /^https?:\/\/[^\s]+$/i.test(value)) || 'Usa un enlace de video que empiece con https://.' },
    { name: 'ingredients', type: 'array', required: true, minRows: 1, maxRows: 60, fields: [
      { name: 'name', type: 'text', required: true, maxLength: 140 },
      { name: 'namePt', type: 'text', maxLength: 140 },
      { name: 'item', type: 'relationship', relationTo: 'pantry', filterOptions: { kind: { equals: 'ingredient' } } },
      { name: 'amount', type: 'number', min: 0, max: 100000 },
      { name: 'measure', type: 'relationship', relationTo: 'pantry', filterOptions: { kind: { equals: 'measure' } } },
      { name: 'allergens', type: 'relationship', relationTo: 'pantry', hasMany: true, filterOptions: { kind: { equals: 'allergen' } } },
    ] },
    { name: 'steps', type: 'array', required: true, minRows: 1, maxRows: 50, fields: [
      { name: 'text', type: 'textarea', required: true, maxLength: 3500 },
      { name: 'textPt', type: 'textarea', maxLength: 3500 },
      { name: 'minutes', type: 'number', defaultValue: 0, min: 0, max: 180 },
      { name: 'seconds', type: 'number', defaultValue: 0, min: 0, max: 59 },
    ] },
  ],
}
