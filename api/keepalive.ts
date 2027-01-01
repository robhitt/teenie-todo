import type { VercelRequest, VercelResponse } from '@vercel/node'

const TABLES = ['lists', 'todos', 'list_shares']

/**
 * Pinged four times a day by Vercel Cron to keep the Supabase free-tier project
 * from being paused for low activity. vercel.json has four once-a-day entries
 * because Vercel's Hobby plan rejects any single schedule that runs more often.
 */
export default async function handler(_req: VercelRequest, res: VercelResponse) {
  const url = process.env.VITE_SUPABASE_URL
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    res.status(500).json({ ok: false, error: 'Missing Supabase env vars' })
    return
  }

  // Real table reads, since Supabase looks at database activity.
  // RLS returns no rows to signed-out requests, so this exposes nothing.
  const statuses = await Promise.all(
    TABLES.map(async (table) => {
      try {
        const response = await fetch(`${url}/rest/v1/${table}?select=id&limit=1`, {
          headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
        })
        return response.status
      } catch {
        return 0 // network failure
      }
    })
  )

  const ok = statuses.every((status) => status === 200)
  res.status(ok ? 200 : 502).json({ ok, statuses })
}
