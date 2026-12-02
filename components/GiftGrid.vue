<script setup lang="ts">
import type { Gift } from '~/utils/gifts'

withDefaults(defineProps<{ gifts: Gift[]; eagerCount?: number; dense?: boolean }>(), { eagerCount: 0, dense: false })
</script>

<template>
  <ul
    class="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6"
    :class="dense ? 'md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5' : 'md:grid-cols-3 lg:grid-cols-4'"
  >
    <li v-for="(gift, index) in gifts" :key="gift.id">
      <GiftTile :gift="gift" :eager="index < eagerCount" />
    </li>
  </ul>
</template>
