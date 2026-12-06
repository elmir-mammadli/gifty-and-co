/** Send visitors on the old test address (sslip.io) to the real domain, so only one address gets indexed. */
export default defineEventHandler((event) => {
  const host = getRequestHost(event, { xForwardedHost: true })
  const origin = useRuntimeConfig(event).public.siteOrigin as string
  if (origin && host.endsWith('.sslip.io')) {
    return sendRedirect(event, `${origin.replace(/\/$/, '')}${event.path}`, 301)
  }
})
