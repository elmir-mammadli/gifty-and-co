import type { UseSeoMetaInput } from '@unhead/schema'

/**
 * Composable for managing meta tags and structured data for products
 */
/**
 * The address people reach the site on. Behind our proxy the server sees "localhost", so prefer
 * the configured address, then the proxy's forwarded host, and only then the request itself.
 */
function publicOrigin() {
  const { siteOrigin, siteUrl } = useRuntimeConfig().public
  if (siteOrigin) return String(siteOrigin).replace(/\/$/, '')
  if (import.meta.client) return window.location.origin
  const headers = useRequestHeaders(['host', 'x-forwarded-host', 'x-forwarded-proto'])
  const host = headers['x-forwarded-host'] || headers.host
  if (host && !/^(localhost|127\.|0\.0\.0\.0)/.test(host)) return `${headers['x-forwarded-proto'] || 'http'}://${host}`
  return `https://${siteUrl}`
}

export function useMetaTags() {
  /** The generated 1200x630 share card, as an absolute address with its size and a text alternative. */
  function shareImage(path: string, alt: string) {
    const image = `${publicOrigin()}/og/${path}`
    return {
      ogImage: image,
      ogImageWidth: 1200,
      ogImageHeight: 630,
      ogImageType: 'image/png',
      ogImageAlt: alt,
      twitterImage: image,
      twitterImageAlt: alt
    }
  }
  
  /**
   * Set product meta tags and structured data
   * @param product Product data
   */
  function setProductMeta(product: {
    name: string
    description?: string
    image?: { filename: string }
    price?: string | number
    category?: string
    brand?: string
    slug?: string
    fullSlug?: string
  }) {
    // Basic meta tags
    const metaInput: UseSeoMetaInput = {
      title: product.name,
      description: product.description || `Check out ${product.name} and other great gift ideas`,
      ogTitle: product.name,
      ogDescription: product.description || `Check out ${product.name} and other great gift ideas`,
      ...shareImage('default.png', product.name),
      twitterCard: 'summary_large_image',
    }
    
    // Set basic meta tags
    useSeoMeta(metaInput)
    
    // Create the structured data for the product
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || `Check out ${product.name} and other great gift ideas`,
      image: product.image?.filename || '',
      ...(product.brand && { brand: {
        '@type': 'Brand',
        name: product.brand
      }}),
      ...(product.price && { offers: {
        '@type': 'Offer',
        price: product.price,
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: `https://${useRuntimeConfig().public.siteUrl}/${product.fullSlug || product.slug || ''}`
      }}),
      ...(product.category && { category: product.category })
    }
    
    // Add structured data as JSON-LD script
    useHead({
      script: [
        {
          type: 'application/ld+json',
          children: JSON.stringify(structuredData)
        }
      ]
    })
  }
  
  /**
   * Set blog post meta tags and structured data
   * @param post Blog post data
   */
  function setBlogMeta(post: {
    title: string
    description?: string
    image?: { filename: string }
    author?: string
    publishDate?: string
    slug?: string
    fullSlug?: string
    category?: string
  }) {
    // Basic meta tags
    const metaInput: UseSeoMetaInput = {
      title: post.title,
      description: post.description || `Read about ${post.title} and discover great gift ideas`,
      ogTitle: post.title,
      ogDescription: post.description || `Read about ${post.title} and discover great gift ideas`,
      ogType: 'article',
      ...shareImage(post.fullSlug ? `${post.fullSlug.replace(/^blog\//, '')}.png` : 'default.png', post.title),
      twitterCard: 'summary_large_image',
    }
    
    // Set basic meta tags
    useSeoMeta(metaInput)
    
    // Create the structured data for the blog post
    const articleData = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description || `Read about ${post.title} and discover great gift ideas`,
      image: post.image?.filename || '',
      datePublished: post.publishDate || new Date().toISOString(),
      ...(post.author && { author: {
        '@type': 'Person',
        name: post.author
      }}),
      ...(post.category && { articleSection: post.category })
    }
    
    // Add structured data as JSON-LD script
    useHead({
      script: [
        {
          type: 'application/ld+json',
          children: JSON.stringify(articleData)
        }
      ]
    })
  }
  
  /**
   * Set category page meta tags
   * @param category Category data
   */
  function setCategoryMeta(category: {
    name: string
    description?: string
    image?: { filename: string }
  }) {
    // Basic meta tags
    const metaInput: UseSeoMetaInput = {
      title: `${category.name} Gift Ideas | Find the Perfect Present`,
      description: category.description || `Browse our selection of ${category.name} gift ideas to find the perfect present for your loved ones.`,
      ogTitle: `${category.name} Gift Ideas | Find the Perfect Present`,
      ogDescription: category.description || `Browse our selection of ${category.name} gift ideas to find the perfect present for your loved ones.`,
      ...shareImage('default.png', category.name),
      twitterCard: 'summary_large_image',
    }
    
    // Set basic meta tags
    useSeoMeta(metaInput)
    
    // Create the structured data for the category page
    const collectionData = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${category.name} Gift Ideas`,
      description: category.description || `Browse our selection of ${category.name} gift ideas to find the perfect present for your loved ones.`
    }
    
    // Add structured data as JSON-LD script
    useHead({
      script: [
        {
          type: 'application/ld+json',
          children: JSON.stringify(collectionData)
        }
      ]
    })
  }
  
  /**
   * Set homepage meta tags
   */
  function setHomeMeta(data?: {
    title?: string
    description?: string
    image?: string
  }) {
    const title = data?.title || 'Fox & Ribbon | Find the Perfect Gift for Every Occasion'
    const description = data?.description || 'Discover carefully curated gift ideas for everyone in your life. Find the perfect presents for birthdays, holidays, and special occasions.'
    
    // Basic meta tags
    useSeoMeta({
      title,
      description,
      ogTitle: title,
      ogDescription: description,
      ...shareImage('default.png', title),
      twitterCard: 'summary_large_image',
    })
    
    // Create the structured data for the homepage
    const websiteData = {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Fox & Ribbon',
      description,
      url: useRuntimeConfig().public.siteUrl
    }
    
    // Add structured data as JSON-LD script
    useHead({
      script: [
        {
          type: 'application/ld+json',
          children: JSON.stringify(websiteData)
        }
      ]
    })
  }
  
  return {
    shareImage,
    setProductMeta,
    setBlogMeta,
    setCategoryMeta,
    setHomeMeta
  }
} 