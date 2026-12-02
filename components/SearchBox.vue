<script setup lang="ts">
/**
 * Plain GET form, so search works before JavaScript loads.
 * With JavaScript it navigates client-side instead of reloading.
 */
const props = withDefaults(
  defineProps<{ placeholder?: string; inputId?: string }>(),
  { placeholder: 'Search gifts', inputId: 'search' }
)

const route = useRoute()
const term = ref(typeof route.query.q === 'string' ? route.query.q : '')

watch(
  () => route.query.q,
  (q) => {
    term.value = typeof q === 'string' ? q : ''
  }
)

const submit = () => navigateTo({ path: '/gifts', query: term.value.trim() ? { q: term.value.trim() } : {} })
</script>

<template>
  <form action="/gifts" method="get" role="search" class="relative w-full" @submit.prevent="submit">
    <label :for="props.inputId" class="sr-only">Search gifts</label>
    <input
      :id="props.inputId"
      v-model="term"
      type="search"
      name="q"
      autocomplete="off"
      :placeholder="props.placeholder"
      class="w-full rounded border-0 bg-mist py-2.5 pl-4 pr-11 text-[15px] text-ink placeholder:text-muted focus:bg-white focus:ring-2 focus:ring-ink"
    />
    <button type="submit" class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded" aria-label="Search">
      <svg class="size-[18px]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <circle cx="9" cy="9" r="6" />
        <path d="m14 14 4 4" />
      </svg>
    </button>
  </form>
</template>
