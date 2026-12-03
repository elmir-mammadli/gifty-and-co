export default defineEventHandler((event) => {
  const { indexable, siteUrl } = useRuntimeConfig(event).public
  setResponseHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  if (!indexable) return 'User-agent: *\nDisallow: /\n'
  return `User-agent: *\nAllow: /\nDisallow: /shortlist\nDisallow: /gifts?\n\nSitemap: https://${siteUrl}/sitemap.xml\n`
})
