<script setup lang="ts">
/**
 * The next few occasions as a single row under the hero. Dates depend on
 * today's date, so the row is filled in by the browser, never by cached HTML.
 */
const occasions = ref<Occasion[]>([])
onMounted(() => {
  occasions.value = upcomingOccasions(new Date(), 6)
})

// Count the days only inside a month; further out, show the date
const when = (occasion: Occasion) => {
  const days = occasion.daysAway ?? 0
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days <= 30) return `In ${days} days`
  return occasion.date?.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) ?? ''
}
</script>

<template>
  <section aria-label="Coming up" class="border-b border-line">
    <ul class="container-site flex min-h-[84px] gap-2 overflow-x-auto py-3 [scrollbar-width:none] sm:gap-3">
      <li v-for="occasion in occasions" :key="occasion.slug" class="shrink-0 xl:flex-1">
        <NuxtLink to="/#calendar" class="flex items-center gap-3 rounded py-1 pl-1 pr-4 hover:bg-mist">
          <img :src="`/images/occasions/small/${occasion.slug}.png`" alt="" width="200" height="151" class="h-12 w-16 object-contain" />
          <span class="whitespace-nowrap leading-tight">
            <span class="block text-[15px] font-bold">{{ occasion.name }}</span>
            <span class="block text-[13px] font-semibold text-sky-ink tabular-nums">{{ when(occasion) }}</span>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
