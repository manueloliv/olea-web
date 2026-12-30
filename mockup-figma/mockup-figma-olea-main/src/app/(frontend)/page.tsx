import { getCatalog } from '@/lib/olea-server'
import OleaApp from './olea-app'

export default async function HomePage() {
  const { dishes, terms } = await getCatalog()
  return <OleaApp dishes={dishes} terms={terms} />
}
