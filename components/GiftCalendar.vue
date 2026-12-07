<script setup lang="ts">
/**
 * The next gift occasions, with a date to order by and a link to their gifts.
 * The server renders names only (so cached HTML never shows a stale
 * countdown); the browser fills in dates once it knows today's date.
 */
const occasions = ref<Occasion[]>(occasionList)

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

// Each occasion opens the catalogue filtered to its gifts and guides
const shopLink = (occasion: Occasion) => ({ path: '/gifts', query: { occasion: occasion.slug } })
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
        <div class="mb-5 mt-3 min-h-[78px] text-[15px] leading-relaxed text-ink/80 tabular-nums">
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
        <NuxtLink
          :to="shopLink(occasion)"
          class="mt-auto inline-flex items-center gap-1.5 self-start rounded px-4 py-2.5 text-[14px] font-bold"
          :class="index === 0 && occasion.date ? 'bg-ink text-white hover:bg-ink/85' : 'bg-sun text-ink hover:bg-sun-dark'"
        >
          Shop {{ occasion.name }} gifts
          <span aria-hidden="true">&rarr;</span>
        </NuxtLink>
      </li>
    </ol>

    <h3 class="mt-12 text-[24px] leading-tight">The rest of the year</h3>
    <ol class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <li v-for="occasion in later" :key="occasion.name">
        <NuxtLink :to="shopLink(occasion)" class="group flex items-center gap-3 rounded bg-white p-3 hover:ring-2 hover:ring-sun">
        <img
          :src="`/images/occasions/small/${occasion.slug}.png`"
          alt=""
          width="200"
          height="151"
          loading="lazy"
          class="h-14 w-[74px] shrink-0 object-contain"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-[16px] font-bold leading-snug">{{ occasion.name }} gifts</p>
          <p class="truncate text-[13px] text-ink/70">{{ occasion.note }}</p>
          <p v-if="occasion.date" class="text-[13px] font-semibold text-sky-ink tabular-nums">
            {{ (occasion.daysAway ?? 0) <= SOON ? `${shortDate(occasion.date)}, in ${occasion.daysAway} days` : formatDate(occasion.date) }}
          </p>
        </div>
          <span class="flex size-10 shrink-0 items-center justify-center rounded border border-line text-[18px] group-hover:border-ink" aria-hidden="true">&rarr;</span>
        </NuxtLink>
      </li>
    </ol>
  </div>
</template>
