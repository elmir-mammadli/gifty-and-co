<script setup lang="ts">
/**
 * The next gift occasions, with a date to order by and a calendar reminder.
 * The server renders names only (so cached HTML never shows a stale
 * countdown); the browser fills in dates once it knows today's date.
 */
const occasions = ref<Occasion[]>(occasionList)
const siteUrl = `https://${useRuntimeConfig().public.siteUrl}`
const { show } = useNotice()

onMounted(() => {
  occasions.value = upcomingOccasions(new Date())
})

// The next four get a card each; the rest of the year is a compact list
const featured = computed(() => occasions.value.slice(0, 4))
const later = computed(() => occasions.value.slice(4))

const DAY = 24 * 60 * 60 * 1000
const formatDate = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', timeZone: 'UTC' })
const shortDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

// A week of slack for delivery
const orderBy = (date: Date) => new Date(date.getTime() - 7 * DAY)

// A day count only helps when the date is close; further out, the date says enough
const SOON = 30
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
    'PRODID:-//Fox & Ribbon//Gift calendar//EN',
    'BEGIN:VEVENT',
    `UID:${occasion.slug}-${stamp(occasion.date)}@foxandribbon.com`,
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
  link.download = `${occasion.slug}-gift-reminder.ics`
  link.click()
  URL.revokeObjectURL(link.href)
  show({ message: `Reminder for ${occasion.name} downloaded. Open it to add it to your calendar.` }, 5000)
}
</script>

<template>
  <div>
    <ol class="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
      <li
        v-for="(occasion, index) in featured"
        :key="occasion.name"
        class="flex flex-col rounded p-6"
        :class="index === 0 && occasion.date ? 'bg-sky' : 'bg-white'"
      >
        <div class="aspect-[4/3]">
          <img
            v-if="occasion.date"
            :src="`/images/occasions/${occasion.slug}.png`"
            alt=""
            width="720"
            height="542"
            loading="lazy"
            class="size-full object-contain"
          />
        </div>
        <h3 class="mt-4 text-[26px] leading-tight">{{ occasion.name }}</h3>
        <p class="mt-1 text-[14px] font-medium text-ink/70">{{ occasion.note }}</p>
        <div class="mt-3 min-h-[78px] text-[15px] leading-relaxed text-ink/80 tabular-nums">
          <template v-if="occasion.date">
            <template v-if="(occasion.daysAway ?? 0) <= SOON">
              <p class="font-bold" :class="index === 0 ? 'text-ink' : 'text-sky-ink'">{{ countdown(occasion.daysAway ?? 0) }}</p>
              <p>{{ formatDate(occasion.date) }}</p>
            </template>
            <p v-else class="font-bold text-sky-ink">{{ formatDate(occasion.date) }}</p>
            <p v-if="(occasion.daysAway ?? 0) > 7">Order by {{ shortDate(orderBy(occasion.date)) }}</p>
            <p v-else>Order now to have it in time</p>
          </template>
        </div>
        <button
          v-if="occasion.date && (occasion.daysAway ?? 0) > 7"
          type="button"
          class="mt-4 self-start text-left text-[14px] font-bold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink"
          @click="addReminder(occasion)"
        >
          Add a reminder to my calendar
        </button>
        <NuxtLink
          v-else-if="occasion.date"
          to="/gifts"
          class="mt-4 self-start text-[14px] font-bold underline decoration-ink/30 decoration-2 underline-offset-4 hover:decoration-ink"
        >
          See gifts
        </NuxtLink>
      </li>
    </ol>

    <h3 class="mt-12 text-[24px] leading-tight">The rest of the year</h3>
    <ol class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <li v-for="occasion in later" :key="occasion.name" class="flex items-center gap-3 rounded bg-white p-3">
        <img
          :src="`/images/occasions/small/${occasion.slug}.png`"
          alt=""
          width="200"
          height="151"
          loading="lazy"
          class="h-14 w-[74px] shrink-0 object-contain"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-[16px] font-bold leading-snug">{{ occasion.name }}</p>
          <p class="truncate text-[13px] text-ink/70">{{ occasion.note }}</p>
          <p v-if="occasion.date" class="text-[13px] font-semibold text-sky-ink tabular-nums">
            {{ (occasion.daysAway ?? 0) <= SOON ? `${shortDate(occasion.date)}, in ${occasion.daysAway} days` : formatDate(occasion.date) }}
          </p>
        </div>
        <button
          v-if="occasion.date"
          type="button"
          class="flex size-10 shrink-0 items-center justify-center rounded border border-line hover:border-ink"
          :aria-label="`Add a reminder for ${occasion.name}`"
          @click="addReminder(occasion)"
        >
          <svg class="size-5" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M10 3a4.5 4.5 0 0 0-4.5 4.5c0 4-1.5 5-1.5 5h12s-1.5-1-1.5-5A4.5 4.5 0 0 0 10 3ZM8.3 15.5a1.8 1.8 0 0 0 3.4 0" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
      </li>
    </ol>
  </div>
</template>
