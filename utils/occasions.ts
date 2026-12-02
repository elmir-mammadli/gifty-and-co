export interface Occasion {
  name: string
  /** Search term used to find matching guides */
  query: string
  date?: Date
  daysAway?: number
}

const DAY = 24 * 60 * 60 * 1000

/** nth (1-based) given weekday (0 = Sunday) of a month, as a UTC timestamp */
const nthWeekday = (year: number, month: number, weekday: number, nth: number) => {
  const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay()
  const offset = (weekday - firstDay + 7) % 7
  return Date.UTC(year, month, 1 + offset + (nth - 1) * 7)
}

const calendar: Array<{ name: string; query: string; on: (year: number) => number }> = [
  { name: 'Valentine’s Day', query: 'valentine', on: (y) => Date.UTC(y, 1, 14) },
  { name: 'Women’s Day', query: 'women', on: (y) => Date.UTC(y, 2, 8) },
  { name: 'Mother’s Day', query: 'mother', on: (y) => nthWeekday(y, 4, 0, 2) },
  { name: 'Father’s Day', query: 'father', on: (y) => nthWeekday(y, 5, 0, 3) },
  { name: 'Halloween', query: 'halloween', on: (y) => Date.UTC(y, 9, 31) },
  { name: 'Thanksgiving', query: 'thanksgiving', on: (y) => nthWeekday(y, 10, 4, 4) },
  { name: 'Christmas', query: 'christmas', on: (y) => Date.UTC(y, 11, 25) }
]

/** Calendar-ordered list without dates. Safe to render on the server and in cached HTML. */
export const occasionList: Occasion[] = calendar.map(({ name, query }) => ({ name, query }))

/** Occasions sorted by how soon they are, with dates and a day count (US dates). */
export function upcomingOccasions(now = new Date(), count = 5): Occasion[] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return calendar
    .map(({ name, query, on }) => {
      let time = on(now.getFullYear())
      if (time < today) time = on(now.getFullYear() + 1)
      return { name, query, date: new Date(time), daysAway: Math.round((time - today) / DAY) }
    })
    .sort((a, b) => a.daysAway - b.daysAway)
    .slice(0, count)
}
