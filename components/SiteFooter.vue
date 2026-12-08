<script setup lang="ts">
const year = new Date().getFullYear()
const more = categories.filter((category) => !category.short)
const popular = audiences[0]
</script>

<template>
  <footer class="mt-24 bg-ink text-white">
    <BrandStrip />
    <div class="container-site py-14">
      <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <NuxtLink to="/" aria-label="Fox &amp; Ribbon home"><img src="/brand/fox-ribbon-light.svg" alt="Fox &amp; Ribbon" width="604" height="120" class="h-11 w-auto" /></NuxtLink>
          <p class="mt-3 max-w-[34ch] text-[15px] leading-relaxed text-white/75">
            A small catalogue of gifts picked by a person, so choosing one takes minutes instead of an evening.
          </p>
        </div>

        <nav aria-label="Shop">
          <h2 class="font-sans text-[15px] font-bold">Shop</h2>
          <ul class="mt-3 space-y-2 text-[15px] text-white/75">
            <li><NuxtLink to="/gifts" class="hover:text-white hover:underline">All gifts</NuxtLink></li>
            <li><NuxtLink to="/guides" class="hover:text-white hover:underline">Gift guides</NuxtLink></li>
            <li><NuxtLink to="/shortlist" class="hover:text-white hover:underline">Your shortlist</NuxtLink></li>
            <li><NuxtLink to="/#calendar" class="hover:text-white hover:underline">Gift calendar</NuxtLink></li>
          </ul>
        </nav>

        <nav aria-label="Who it’s for">
          <h2 class="font-sans text-[15px] font-bold">Who it’s for</h2>
          <ul class="mt-3 space-y-2 text-[15px] text-white/75">
            <li v-for="category in [...audiences, ...more]" :key="category.slug">
              <NuxtLink :to="`/blog/${category.slug}`" class="hover:text-white hover:underline">{{ category.title }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <nav :aria-label="popular.title">
          <h2 class="font-sans text-[15px] font-bold">{{ popular.title }}</h2>
          <ul class="mt-3 space-y-2 text-[15px] text-white/75">
            <li v-for="sub in popular.subcategories.slice(0, 6)" :key="sub.slug">
              <NuxtLink :to="`/blog/${popular.slug}/${sub.slug}`" class="hover:text-white hover:underline">
                {{ sub.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </div>

      <div class="mt-12 border-t border-white/20 pt-6 text-sm leading-relaxed text-white/70">
        <p class="max-w-[80ch]">
          As an Amazon Associate, Fox &amp; Ribbon earns from qualifying purchases. We don’t show prices because they
          change; Amazon always has the current one.
        </p>
        <p class="mt-2 flex flex-wrap gap-x-4">
          <span>&copy; {{ year }} Fox &amp; Ribbon</span>
          <NuxtLink to="/privacy" class="underline hover:text-white">Privacy policy</NuxtLink>
        </p>
      </div>
    </div>
  </footer>
</template>
