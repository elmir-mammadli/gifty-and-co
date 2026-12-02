<script setup lang="ts">
/**
 * The next few occasions as a single row under the hero. Dates depend on
 * today's date, so the row is filled in by the browser, never by cached HTML.
 */
const occasions = ref<Occasion[]>([])
onMounted(() => {
  occasions.value = upcomingOccasions(new Date(), 6)
})

const when = (days: number) => (days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`)
</script>

<template>
  <section aria-label="Coming up" class="border-b border-line">
    <ul class="container-site flex min-h-[84px] gap-2 overflow-x-auto py-3 [scrollbar-width:none] sm:gap-3">
      <li v-for="occasion in occasions" :key="occasion.slug" class="shrink-0 xl:flex-1">
        <NuxtLink to="/#calendar" class="flex items-center gap-3 rounded py-1 pl-1 pr-4 hover:bg-mist">
          <img :src="`/images/occasions/small/${occasion.slug}.png`" alt="" width="200" height="151" class="h-12 w-16 object-contain" />
          <span class="whitespace-nowrap leading-tight">
            <span class="block text-[15px] font-bold">{{ occasion.name }}</span>
            <span class="block text-[13px] font-semibold text-sky-ink tabular-nums">{{ when(occasion.daysAway ?? 0) }}</span>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>
