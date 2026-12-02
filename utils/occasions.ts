export interface Occasion {
  name: string
  /** File name of the picture in /images/occasions and the key for reminders */
  slug: string
  /** Search term used to find matching guides */
  query: string
  /** Who people usually buy for */
  note: string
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

/** Easter Sunday (Western), by the anonymous Gregorian algorithm */
const easter = (year: number) => {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return Date.UTC(year, month, day)
}

/** First evening of Hanukkah. It follows the Hebrew calendar, so the dates are listed. */
const hanukkah: Record<number, [number, number]> = {
  2026: [11, 4],
  2027: [11, 24],
  2028: [11, 12],
  2029: [11, 1],
  2030: [11, 20]
}

const thanksgiving = (y: number) => nthWeekday(y, 10, 4, 4)

type Entry = Pick<Occasion, 'name' | 'slug' | 'query' | 'note'> & { on: (year: number) => number | null }

const calendar: Entry[] = [
  { name: 'New Year’s Day', slug: 'new-year', query: 'new year', note: 'Hosts and fresh starts', on: (y) => Date.UTC(y, 0, 1) },
  { name: 'Valentine’s Day', slug: 'valentine', query: 'valentine', note: 'Husbands and boyfriends', on: (y) => Date.UTC(y, 1, 14) },
  { name: 'Women’s Day', slug: 'women', query: 'women', note: 'Mums, sisters and colleagues', on: (y) => Date.UTC(y, 2, 8) },
  { name: 'Easter', slug: 'easter', query: 'easter', note: 'Family and kids', on: easter },
  { name: 'Mother’s Day', slug: 'mother', query: 'mother', note: 'Mums and grandmothers', on: (y) => nthWeekday(y, 4, 0, 2) },
  { name: 'Father’s Day', slug: 'father', query: 'father', note: 'Dads and grandfathers', on: (y) => nthWeekday(y, 5, 0, 3) },
  { name: 'Independence Day', slug: 'independence', query: 'summer', note: 'Cookout hosts', on: (y) => Date.UTC(y, 6, 4) },
  // The Sunday after Labor Day (first Monday of September)
  { name: 'Grandparents Day', slug: 'grandparents', query: 'grandpa', note: 'Grandma and grandpa', on: (y) => nthWeekday(y, 8, 1, 1) + 6 * DAY },
  { name: 'Boss’s Day', slug: 'boss', query: 'boss', note: 'Managers and mentors', on: (y) => Date.UTC(y, 9, 16) },
  { name: 'Sweetest Day', slug: 'sweetest', query: 'sweetest', note: 'Partners and friends', on: (y) => nthWeekday(y, 9, 6, 3) },
  { name: 'Halloween', slug: 'halloween', query: 'halloween', note: 'Kids and party hosts', on: (y) => Date.UTC(y, 9, 31) },
  { name: 'Thanksgiving', slug: 'thanksgiving', query: 'thanksgiving', note: 'Hosts and family', on: thanksgiving },
  { name: 'Black Friday', slug: 'black-friday', query: 'deal', note: 'Buy early for December', on: (y) => thanksgiving(y) + DAY },
  { name: 'Hanukkah', slug: 'hanukkah', query: 'hanukkah', note: 'Eight nights, family', on: (y) => (hanukkah[y] ? Date.UTC(y, ...hanukkah[y]) : null) },
  { name: 'Christmas', slug: 'christmas', query: 'christmas', note: 'Everyone on the list', on: (y) => Date.UTC(y, 11, 25) }
]

/** Calendar-ordered list without dates. Safe to render on the server and in cached HTML. */
export const occasionList: Occasion[] = calendar.map(({ name, slug, query, note }) => ({ name, slug, query, note }))

/** Occasions sorted by how soon they are, with dates and a day count (US dates). */
export function upcomingOccasions(now = new Date(), count = calendar.length): Occasion[] {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const upcoming: Occasion[] = []
  for (const { name, slug, query, note, on } of calendar) {
    let time = on(now.getFullYear())
    if (time === null || time < today) time = on(now.getFullYear() + 1)
    if (time === null) continue
    upcoming.push({ name, slug, query, note, date: new Date(time), daysAway: Math.round((time - today) / DAY) })
  }
  return upcoming.sort((a, b) => (a.daysAway ?? 0) - (b.daysAway ?? 0)).slice(0, count)
}
