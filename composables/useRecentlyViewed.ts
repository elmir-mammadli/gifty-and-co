const STORAGE_KEY = 'gifty-recent'
const LIMIT = 10

/** Gifts the visitor opened in quick view, newest first. Browser-only, like the shortlist. */
export function useRecentlyViewed() {
  const ids = useState<string[]>('recently-viewed', () => [])
  const ready = useState('recently-viewed-ready', () => false)

  const load = () => {
    if (ready.value || !import.meta.client) return
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
      if (Array.isArray(stored)) ids.value = stored.filter((id) => typeof id === 'string').slice(0, LIMIT)
    } catch {
      // Storage can be blocked; the list then lasts for this visit only
    }
    ready.value = true
  }

  const add = (id: string) => {
    ids.value = [id, ...ids.value.filter((entry) => entry !== id)].slice(0, LIMIT)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.value))
    } catch {
      // See load()
    }
  }

  return { ids, load, add }
}
