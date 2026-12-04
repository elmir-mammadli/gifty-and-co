<script setup lang="ts">
const { data: guides } = await useGuides()

useSeoMeta({
  title: 'Gift guides | Fox & Ribbon',
  description: 'Every Fox & Ribbon gift guide in one place: short, hand-picked lists by interest and occasion.'
})
</script>

<template>
  <div class="container-site pb-8 pt-8">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: 'Gift guides' }]" />
    <h1 class="mt-4 text-[40px] leading-none sm:text-[56px]">Gift guides</h1>
    <p class="mt-4 max-w-[56ch] text-[18px] leading-relaxed text-ink/75">
      Short lists built around one person or one occasion. Each one takes a few minutes to read.
    </p>

    <ul class="mt-8 grid gap-x-10 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="guide in guides" :key="guide.id" class="border-b border-line py-4">
        <GuideCard :guide="guide" />
      </li>
    </ul>
  </div>
</template>
