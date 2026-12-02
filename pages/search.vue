<script setup lang="ts">
// Search now lives in the catalogue; keep old /search links working.
const route = useRoute()
await navigateTo({ path: '/gifts', query: route.query }, { redirectCode: 301 })
</script>

<template>
  <div></div>
</template>
