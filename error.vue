<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number; statusMessage?: string } }>()
const notFound = computed(() => props.error?.statusCode === 404)

useSeoMeta({ title: () => (notFound.value ? 'Page not found | Fox & Ribbon' : 'Something went wrong | Fox & Ribbon') })
</script>

<template>
  <NuxtLayout>
    <div class="container-site py-20">
      <h1 class="text-[40px] leading-none sm:text-[56px]">
        {{ notFound ? 'We couldn’t find that page' : 'Something went wrong' }}
      </h1>
      <p class="mt-4 max-w-[52ch] text-[19px] leading-relaxed text-ink/75">
        {{
          notFound
            ? 'The guide may have moved or been renamed. The catalogue and the homepage are good places to start again.'
            : 'The page failed to load. Try again in a moment.'
        }}
      </p>
      <div class="mt-7 flex flex-wrap gap-3">
        <button type="button" class="btn-primary" @click="clearError({ redirect: '/gifts' })">Browse all gifts</button>
        <button type="button" class="btn-quiet" @click="clearError({ redirect: '/' })">Back to the homepage</button>
      </div>
    </div>
  </NuxtLayout>
</template>
