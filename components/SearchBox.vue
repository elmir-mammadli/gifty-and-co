<script setup lang="ts">
/**
 * Plain GET form, so search works before JavaScript loads.
 * With JavaScript it suggests as you type: finished words, sections, occasions, guides and gifts.
 * Arrow keys move through the list, Enter opens the highlighted row, Escape closes it.
 */
const props = withDefaults(
  defineProps<{ placeholder?: string; inputId?: string }>(),
  { placeholder: 'Search gifts', inputId: 'search' }
)

interface Hit { title: string; path?: string; gift?: string; note?: string; image?: string }
interface Suggestions { completions: string[]; sections: Hit[]; occasions: Hit[]; guides: Hit[]; gifts: Hit[] }
interface Row extends Hit { kind: 'search' | 'section' | 'occasion' | 'guide' | 'gift'; group: string }

const route = useRoute()
const { open: openGift } = useQuickView()
const term = ref(typeof route.query.q === 'string' ? route.query.q : '')
const suggestions = ref<Suggestions | null>(null)
const expanded = ref(false)
const active = ref(-1)
const listId = `${props.inputId}-suggestions`

watch(
  () => route.query.q,
  (q) => {
    term.value = typeof q === 'string' ? q : ''
  }
)
// Leaving the page closes the list
watch(() => route.fullPath, () => close())

const rows = computed<Row[]>(() => {
  const s = suggestions.value
  const typed = term.value.trim()
  if (!s || typed.length < 2) return []
  return [
    ...s.completions.map((title) => ({ title, kind: 'search' as const, group: 'Searches' })),
    ...s.sections.map((hit) => ({ ...hit, kind: 'section' as const, group: 'Sections' })),
    ...s.occasions.map((hit) => ({ ...hit, kind: 'occasion' as const, group: 'Occasions' })),
    ...s.guides.map((hit) => ({ ...hit, kind: 'guide' as const, group: 'Gift guides' })),
    ...s.gifts.map((hit) => ({ ...hit, kind: 'gift' as const, group: 'Gifts' })),
    { title: `Search for “${typed}”`, kind: 'search' as const, group: '' }
  ]
})

let timer: ReturnType<typeof setTimeout> | undefined
let latest = 0
const fetchSuggestions = (value: string) => {
  clearTimeout(timer)
  const q = value.trim()
  if (q.length < 2) {
    suggestions.value = null
    return
  }
  timer = setTimeout(async () => {
    const ticket = ++latest
    try {
      const data = await $fetch<Suggestions>('/api/suggest', { query: { q } })
      // Ignore answers that arrive after a newer request
      if (ticket === latest) {
        suggestions.value = data
        active.value = -1
      }
    } catch {
      if (ticket === latest) suggestions.value = null
    }
  }, 120)
}

const onInput = () => {
  expanded.value = true
  fetchSuggestions(term.value)
}

const close = () => {
  expanded.value = false
  active.value = -1
}

const submit = (value = term.value) => {
  term.value = value.trim()
  close()
  return navigateTo({ path: '/gifts', query: term.value ? { q: term.value } : {} })
}

const choose = (row: Row) => {
  if (row.kind === 'search') return submit(row.group ? row.title : term.value)
  close()
  if (row.gift) return openGift(row.gift)
  if (row.path) return navigateTo(row.path)
}

const showList = computed(() => expanded.value && rows.value.length > 0)

const onKeydown = (event: KeyboardEvent) => {
  if (!showList.value) {
    if (event.key === 'ArrowDown' && rows.value.length) expanded.value = true
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = (active.value + 1) % rows.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = active.value <= 0 ? rows.value.length - 1 : active.value - 1
  } else if (event.key === 'Escape') {
    close()
  } else if (event.key === 'Enter' && active.value >= 0) {
    event.preventDefault()
    choose(rows.value[active.value])
  }
}

/** Split a title so the typed words can be shown in bold. */
const parts = (title: string) => {
  const terms = term.value.trim().split(/\s+/).filter((t) => t.length > 1).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!terms.length) return [{ text: title, match: false }]
  return title
    .split(new RegExp(`(${terms.join('|')})`, 'gi'))
    .filter(Boolean)
    .map((text) => ({ text, match: terms.some((t) => new RegExp(`^${t}$`, 'i').test(text)) }))
}

const optionId = (index: number) => `${listId}-${index}`
</script>

<template>
  <form action="/gifts" method="get" role="search" class="relative w-full" @submit.prevent="submit()">
    <label :for="props.inputId" class="sr-only">Search gifts</label>
    <input
      :id="props.inputId"
      v-model="term"
      type="search"
      name="q"
      autocomplete="off"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="showList"
      :aria-controls="listId"
      :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
      :placeholder="props.placeholder"
      class="w-full rounded border-0 bg-mist py-2.5 pl-4 pr-11 text-[15px] text-ink placeholder:text-muted focus:bg-white focus:ring-2 focus:ring-ink"
      @input="onInput"
      @focus="expanded = true"
      @blur="close"
      @keydown="onKeydown"
    />
    <button type="submit" class="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded" aria-label="Search">
      <svg class="size-[18px]" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
        <circle cx="9" cy="9" r="6" />
        <path d="m14 14 4 4" />
      </svg>
    </button>

    <ul
      v-show="showList"
      :id="listId"
      role="listbox"
      aria-label="Search suggestions"
      class="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded bg-white py-2 shadow-lg ring-1 ring-line"
    >
      <template v-for="(row, index) in rows" :key="`${row.kind}-${row.title}-${index}`">
        <li
          v-if="row.group && row.group !== rows[index - 1]?.group"
          role="presentation"
          class="px-4 pb-1 pt-3 text-[12px] font-semibold text-muted first:pt-1"
        >
          {{ row.group }}
        </li>
        <li
          :id="optionId(index)"
          role="option"
          :aria-selected="index === active"
          class="flex cursor-pointer items-center gap-3 px-4 py-2 text-[15px]"
          :class="[index === active ? 'bg-sun-tint' : 'hover:bg-mist', !row.group ? 'mt-1 border-t border-line pt-3 font-semibold' : '']"
          @mousedown.prevent="choose(row)"
          @mousemove="active = index"
        >
          <span v-if="row.kind === 'gift'" class="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded bg-white ring-1 ring-line">
            <img v-if="row.image" :src="row.image" alt="" class="size-full object-contain" loading="lazy" />
          </span>
          <svg v-else-if="row.kind === 'search'" class="size-4 shrink-0 text-muted" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" />
          </svg>
          <span class="min-w-0 flex-1">
            <span class="block truncate">
              <template v-for="(part, p) in parts(row.title)" :key="p">
                <strong v-if="part.match" class="font-bold">{{ part.text }}</strong>
                <template v-else>{{ part.text }}</template>
              </template>
            </span>
            <span v-if="row.note" class="block truncate text-[13px] text-muted">{{ row.note }}</span>
          </span>
        </li>
      </template>
    </ul>
  </form>
</template>
