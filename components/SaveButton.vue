<script setup lang="ts">
/** Heart toggle that adds a gift to, or removes it from, the shortlist. */
const props = withDefaults(defineProps<{ id: string; title: string; labelled?: boolean }>(), { labelled: false })
const { has, toggle } = useShortlist()
const { show } = useNotice()
const saved = computed(() => has(props.id))

const onClick = () => {
  toggle(props.id)
  show(
    saved.value
      ? { message: 'Saved to your shortlist', action: { label: 'View', to: '/shortlist' } }
      : { message: 'Removed from your shortlist' }
  )
}
</script>

<template>
  <button
    type="button"
    :aria-pressed="saved"
    :aria-label="labelled ? undefined : `${saved ? 'Remove' : 'Save'} ${title}`"
    :class="[
      labelled
        ? 'btn border-2 bg-white'
        : 'flex size-9 items-center justify-center rounded bg-white shadow-[0_1px_3px_rgba(20,20,20,0.18)] transition-transform hover:scale-110 active:scale-95 motion-reduce:transition-none',
      labelled ? (saved ? 'border-berry text-berry-ink' : 'border-ink text-ink hover:bg-berry-tint') : saved ? 'text-berry' : 'text-ink'
    ]"
    @click.stop="onClick"
  >
    <svg class="size-[18px]" viewBox="0 0 20 20" :fill="saved ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M10 17s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 6.2a3.6 3.6 0 0 1 6.5 2.2C16.5 13.1 10 17 10 17Z" />
    </svg>
    <template v-if="labelled">{{ saved ? 'Saved' : 'Save' }}</template>
  </button>
</template>
