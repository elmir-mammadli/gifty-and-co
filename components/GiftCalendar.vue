<script setup lang="ts">
/**
 * The next gift occasions, with a date to order by and a calendar reminder.
 * The server renders names only (so cached HTML never shows a stale
 * countdown); the browser fills in dates once it knows today's date.
 */
const occasions = ref<Occasion[]>(occasionList.slice(0, 4))
const siteUrl = `https://${useRuntimeConfig().public.siteUrl}`

onMounted(() => {
  occasions.value = upcomingOccasions(new Date(), 4)
})

const DAY = 24 * 60 * 60 * 1000
const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', timeZone: 'UTC' })
const shortDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

// A week of slack for delivery
const orderBy = (date: Date) => new Date(date.getTime() - 7 * DAY)

const countdown = (days: number) => {
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `${days} days to go`
}

const stamp = (date: Date) => date.toISOString().slice(0, 10).replace(/-/g, '')

/** Download an all-day calendar event on the "order by" date. */
const addReminder = (occasion: Occasion) => {
  if (!occasion.date) return
  const day = orderBy(occasion.date)
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gifty & Co//Gift calendar//EN',
    'BEGIN:VEVENT',
    `UID:${occasion.query}-${stamp(occasion.date)}@giftyand.co`,
    `DTSTAMP:${stamp(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${stamp(day)}`,
    `DTEND;VALUE=DATE:${stamp(new Date(day.getTime() + DAY))}`,
    `SUMMARY:Order a gift for ${occasion.name}`,
    `DESCRIPTION:${occasion.name} is on ${formatDate(occasion.date)}. Gift ideas: ${siteUrl}/gifts`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n')

  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  link.download = `${occasion.query}-gift-reminder.ics`
  link.click()
  URL.revokeObjectURL(link.href)
}
</script>

<template>
  <ol class="grid gap-px overflow-hidden rounded bg-white/20 sm:grid-cols-2 lg:grid-cols-4">
    <li v-for="(occasion, index) in occasions" :key="occasion.name" class="flex flex-col bg-ink p-6">
      <h3 class="text-[26px] leading-tight" :class="index === 0 && occasion.date ? 'text-sun' : ''">{{ occasion.name }}</h3>
      <div class="mt-3 min-h-[78px] text-[15px] leading-relaxed text-white/75 tabular-nums">
        <template v-if="occasion.date">
          <p class="font-bold text-white">{{ countdown(occasion.daysAway ?? 0) }}</p>
          <p>{{ formatDate(occasion.date) }}</p>
          <p v-if="(occasion.daysAway ?? 0) > 7">Order by {{ shortDate(orderBy(occasion.date)) }}</p>
          <p v-else>Order now to have it in time</p>
        </template>
      </div>
      <button
        v-if="occasion.date && (occasion.daysAway ?? 0) > 7"
        type="button"
        class="mt-4 self-start text-[14px] font-bold underline decoration-white/40 decoration-2 underline-offset-4 hover:decoration-sun"
        @click="addReminder(occasion)"
      >
        Add a reminder to my calendar
      </button>
      <NuxtLink
        v-else-if="occasion.date"
        to="/gifts"
        class="mt-4 self-start text-[14px] font-bold underline decoration-white/40 decoration-2 underline-offset-4 hover:decoration-sun"
      >
        See gifts
      </NuxtLink>
    </li>
  </ol>
</template>
