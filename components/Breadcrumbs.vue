<script setup lang="ts">
defineProps<{ items: Array<{ label: string; to?: string }> }>()
</script>

<template>
  <nav aria-label="Breadcrumb" class="text-sm font-medium text-ink/70">
    <ol class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <li v-for="(item, index) in items" :key="item.label" class="flex items-center gap-2">
        <span v-if="index > 0" aria-hidden="true">/</span>
        <NuxtLink v-if="item.to" :to="item.to" class="hover:text-ink hover:underline">{{ item.label }}</NuxtLink>
        <span v-else aria-current="page" class="text-ink">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>
