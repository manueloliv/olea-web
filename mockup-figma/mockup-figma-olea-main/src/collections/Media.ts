import type { CollectionConfig } from 'payload'

import { createFolderField, createTagField } from 'payload'
import { refreshCatalog } from './Olea'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
    create: ({ req }) => req.user?.collection === 'admins' || req.user?.collection === 'users',
    update: ({ req }) => req.user?.collection === 'admins',
    delete: () => false,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  hooks: { afterChange: [({ doc }) => { refreshCatalog(); return doc }] },
  upload: { mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'], modifyResponseHeaders: ({ headers }) => { headers.set('Cache-Control', 'public, max-age=3600'); return headers } },
}
