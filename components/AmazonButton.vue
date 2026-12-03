<script setup lang="ts">
/**
 * Affiliate link out to Amazon. `sponsored` tells search engines it is a paid link.
 * The label never names a price: Amazon's rules forbid showing stale ones.
 */
const props = withDefaults(defineProps<{ href: string; label?: string; variant?: 'primary' | 'sun' | 'text' }>(), {
  label: 'Check price on Amazon',
  variant: 'primary'
})
const link = computed(() => affiliateUrl(props.href, useRuntimeConfig().public.associateTag))
</script>

<template>
  <a
    :href="link"
    target="_blank"
    rel="sponsored nofollow noopener"
    :class="{
      'btn-primary': variant === 'primary',
      'btn-sun': variant === 'sun',
      'inline-flex items-center gap-1.5 text-[14px] font-bold underline decoration-2 underline-offset-4 hover:decoration-sun': variant === 'text'
    }"
  >
    {{ label }}
    <svg class="size-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
      <path d="M6 3h7v7M13 3 3 13" />
    </svg>
    <span class="sr-only">(opens in a new tab)</span>
  </a>
</template>
