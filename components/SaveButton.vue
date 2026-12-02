<script setup lang="ts">
/** Heart toggle that adds a gift to, or removes it from, the shortlist. */
const props = withDefaults(defineProps<{ id: string; title: string; labelled?: boolean }>(), { labelled: false })
const { has, toggle } = useShortlist()
const saved = computed(() => has(props.id))
</script>

<template>
  <button
    type="button"
    :aria-pressed="saved"
    :aria-label="labelled ? undefined : `${saved ? 'Remove' : 'Save'} ${title}`"
    :class="
      labelled
        ? 'btn-quiet'
        : 'flex size-9 items-center justify-center rounded bg-white text-ink shadow-[0_1px_3px_rgba(20,20,20,0.18)] transition-transform hover:scale-110 motion-reduce:transition-none'
    "
    @click.stop="toggle(id)"
  >
    <svg class="size-[18px]" viewBox="0 0 20 20" :fill="saved ? '#D12B4A' : 'none'" :stroke="saved ? '#D12B4A' : 'currentColor'" stroke-width="2" aria-hidden="true">
      <path d="M10 17s-6.5-3.9-6.5-8.6A3.6 3.6 0 0 1 10 6.2a3.6 3.6 0 0 1 6.5 2.2C16.5 13.1 10 17 10 17Z" />
    </svg>
    <template v-if="labelled">{{ saved ? 'Saved' : 'Save' }}</template>
  </button>
</template>
