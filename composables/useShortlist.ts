const STORAGE_KEY = 'gifty-shortlist'

/**
 * Gifts the visitor has saved. Kept in the browser only (localStorage),
 * so there is no account and nothing is sent to a server.
 */
export function useShortlist() {
  const ids = useState<string[]>('shortlist', () => [])
  const ready = useState('shortlist-ready', () => false)

  const load = () => {
    if (ready.value || !import.meta.client) return
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(stored)) ids.value = stored.filter((id) => typeof id === 'string')
    } catch {
      // Storage can be blocked (private windows); the list then lasts for this visit only
    }
    ready.value = true
  }

  const persist = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.value))
    } catch {
      // See load()
    }
  }

  const has = (id: string) => ids.value.includes(id)

  const toggle = (id: string) => {
    ids.value = has(id) ? ids.value.filter((entry) => entry !== id) : [...ids.value, id]
    persist()
  }

  const clear = () => {
    ids.value = []
    persist()
  }

  return { ids, ready, load, has, toggle, clear }
}
