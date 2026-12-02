<script setup lang="ts">
import { useMetaTags } from '~/composables/useMetaTags';

const route = useRoute();
const { getStory } = useStoryblokCache();
const { setProductMeta } = useMetaTags();

// Get the product data
const product = await getStory(
  `products/${route.params.slug}`, 
  { version: 'draft' },
  3600 * 1000 // Cache for 1 hour
);

// Set meta tags and structured data for the product
setProductMeta({
  name: product.name,
  description: product.content?.description,
  image: product.content?.image,
  price: product.content?.price,
  brand: product.content?.brand,
  category: product.content?.category,
  fullSlug: product.full_slug
});

// Format price with dollar sign
const formattedPrice = computed(() => {
  if (!product.content?.price) return '';
  return `$${product.content.price}`;
});

// Handle affiliate link click
function trackAffiliateClick() {
  // You can add analytics tracking here if needed
  console.log('Affiliate link clicked');
}
</script>

<template>
  <div class="container-site pt-8 md:pt-10">
    <Breadcrumbs :items="[{ label: 'Home', to: '/' }, { label: product.name }]" />

    <div class="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
      <!-- Product image -->
      <div class="flex aspect-square items-center justify-center self-start rounded bg-mist p-8">
        <img
          v-if="product.content?.image?.filename"
          :src="sbImage(product.content.image.filename, 1000)"
          :alt="product.name"
          class="max-h-full max-w-full object-contain mix-blend-multiply"
        />
      </div>

      <!-- Product details -->
      <div>
        <p v-if="product.content?.brand" class="text-[15px] font-semibold text-muted">{{ product.content.brand }}</p>
        <h1 class="mt-1 text-[36px] leading-[1.1] md:text-[44px]">{{ product.name }}</h1>


        <div
          class="mt-5 space-y-4 text-[17px] leading-relaxed text-ink/85"
          v-html="product.content?.description"
        ></div>

        <div v-if="product.content?.features?.length" class="mt-8">
          <h2 class="text-[22px]">Highlights</h2>
          <ul class="mt-3 list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink/85">
            <li v-for="(feature, index) in product.content.features" :key="index">{{ feature }}</li>
          </ul>
        </div>

        <div v-if="product.content?.affiliate_link" class="mt-8" @click="trackAffiliateClick">
          <AmazonButton :href="product.content.affiliate_link" />
          <p class="mt-3 text-sm text-muted">
            As an Amazon Associate we earn from qualifying purchases. Amazon shows the current price.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
