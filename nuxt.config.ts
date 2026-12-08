// https://nuxt.com/docs/api/configuration/nuxt-config

const isProduction = process.env.NODE_ENV === 'production'
const storyblokAccesstoken = process.env.STORYBLOK_TOKEN ?? ''
if (!storyblokAccesstoken) throw new Error('Set STORYBLOK_TOKEN in .env (see .env.example)')

export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
    '@nuxt/image',
    '@nuxtjs/tailwindcss',
    'nuxt-icons',
    ['@storyblok/nuxt', { accessToken: storyblokAccesstoken }],
    "@nuxt/scripts",
    '@nuxtjs/sitemap',
  ],

  site: {
    url: 'https://foxandribbon.com',
  },

  sitemap: {
    hostname: 'https://foxandribbon.com',
    gzip: true,
    // Personal and search-result pages are not for search engines (shortlist is noindex and blocked in robots.txt)
    exclude: ['/shortlist', '/search'],
  },
  
  runtimeConfig: {
    // Server only (never sent to the browser): used by the share-image route to read guides
    storyblokToken: storyblokAccesstoken,
    public: {
      siteUrl: 'foxandribbon.com',
      // Full address the site is reached on (for share images). Empty = work it out from the request.
      siteOrigin: '',
      // Amazon Associates Store ID, added to every amazon.com link on the site
      associateTag: 'giftyandco-20',
      // Search engines may index the site only when this is true. Set NUXT_PUBLIC_INDEXABLE=true on the real domain.
      indexable: false
    }
  },

  imports: {
    autoImport: true
  },

  image: {
    domains: ['m.media-amazon.com', 'images-amazon.com', 'images-na.ssl-images-amazon.com'],
    screens: {
      sm: 639,
      md: 867,
      lg: 1023,
      xl: 1279,
      rD: 1359,
      '2rD': 1439,
      xxl: 1599,
      '3xl': 1919
    },
    densities: [1, 2],
    format: ['webp'],
    quality: 80
  },

  // The design is light-only; stop Nuxt UI from switching to dark mode
  colorMode: {
    preference: 'light',
    fallback: 'light',
    storageKey: 'gifty-color-mode'
  },

  ssr: true,

  nitro: {
    storage: {
      cache: {
        driver: 'fs',
        base: './.cache',
      },
      storyblok: {
        driver: 'fs',
        base: './.cache/storyblok'
      }
    },
    prerender: {
      crawlLinks: true,
      // Guides are found by crawling links from the homepage.
      // ('/blog/*' is not a pattern here; it was requested as a literal URL and failed the build.)
      routes: ['/'],
      // The catalogue depends on its query string (?for=, ?into=, ?occasion=), so it is rendered per request
      ignore: ['/gifts'],
    },
    // Caching is production-only. In development it serves stale pages and
    // makes the browser hold on to old CSS and JS.
    routeRules: isProduction ? {
      // Homepage - SSR with cache
      '/': { 
        cache: { 
          maxAge: 60 * 60, // 1 hour
          staleMaxAge: 24 * 60 * 60, // 1 day as stale (serve while revalidating)
          swr: true // Stale-while-revalidate
        }
      },
      // Product pages - SSR with cache
      '/products/**': { 
        cache: { 
          maxAge: 60 * 30, // 30 minutes
          staleMaxAge: 24 * 60 * 60, // 1 day
          swr: true,
        }
      },
      // Blog pages - SSR with cache
      '/blog/**': { 
        cache: { 
          maxAge: 60 * 60, // 1 hour
          staleMaxAge: 24 * 60 * 60, // 1 day
          swr: true,
        }
      },
      // API routes - SSR with short cache
      '/api/**': { 
        cache: { 
          maxAge: 60 * 5, // 5 minutes
          swr: true 
        }
      },
      // Static assets - cache headers
      '/_nuxt/**': { 
        headers: { 
          'cache-control': 'public, max-age=31536000, immutable' 
        }
      },
      // Images - cache headers
      '/images/**': { 
        headers: { 
          'cache-control': 'public, max-age=31536000, immutable' 
        }
      }
    } : {}
  },

  app:{
    head: {
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'theme-color', content: '#F2852B' },
        // Pinterest website claim for the @foxandribbon account
        { name: 'p:domain_verify', content: 'f88cbdfb067a7abeeffcfcdce0894db7' }
      ],
      link: [
        // Fox & Ribbon icon for browser tabs and home screens
        { rel: 'icon', type: 'image/svg+xml', href: '/brand/fox.svg' },
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        // Bricolage Grotesque (display) + Hanken Grotesk (text)
        {
          href: 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Hanken+Grotesk:wght@400;500;600;700&display=swap',
          rel: 'stylesheet'
        },
      ],
    }
  },
})