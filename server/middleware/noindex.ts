// Until the site is on its real domain, keep it out of search results
export default defineEventHandler((event) => {
  if (!useRuntimeConfig(event).public.indexable) {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  }
})
