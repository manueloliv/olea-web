import { auth, getWorkspace, loadPayload } from '@/lib/olea-server'

const cache = { 'Cache-Control': 'private, no-store' }
export async function GET() {
  return Response.json(await getWorkspace(), { headers: cache })
}
export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  if (!origin || (new URL(origin).host !== host && origin !== process.env.FIGMA_PUBLIC_URL)) return new Response(null, { status: 403 })
  try {
    const data = await request.json()
    if (data.action === 'logout') {
      await auth.logout()
      return Response.json({ ok: true }, { headers: cache })
    }
    if (data.action !== 'login' && data.action !== 'signup') return new Response(null, { status: 400 })
    const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
    const password = typeof data.password === 'string' ? data.password : ''
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) return new Response(null, { status: 400 })
    if (data.action === 'signup') await (await loadPayload()).create({ collection: 'users', overrideAccess: false, data: { email, password, role: 'member' } })
    await auth.login(email, password)
    return Response.json({ ok: true }, { headers: cache })
  } catch {
    return new Response(null, { status: 401, headers: cache })
  }
}
