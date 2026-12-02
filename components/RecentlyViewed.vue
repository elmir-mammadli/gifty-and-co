<script setup lang="ts">
import type { Gift } from '~/utils/gifts'

/** A strip of the gifts this visitor opened most recently. Renders nothing until there are two. */
const props = defineProps<{ gifts: Gift[] }>()
const { ids, load } = useRecentlyViewed()
onMounted(load)

const recent = computed(() =>
  ids.value.map((id) => findGift(props.gifts, id)).filter((gift): gift is Gift => !!gift).slice(0, 5)
)
</script>

<template>
  <section v-if="recent.length >= 2" aria-labelledby="recent-heading">
    <h2 id="recent-heading" class="section-title">You looked at</h2>
    <GiftGrid :gifts="recent" dense class="mt-7" />
  </section>
</template>
