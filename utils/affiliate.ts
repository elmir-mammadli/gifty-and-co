/**
 * Adds the Amazon Associates tag to an Amazon product link, replacing any tag
 * already on it. Links to other sites, and amzn.to short links (which carry
 * the tag they were made with), come back unchanged.
 */
export function affiliateUrl(raw: string, tag: string) {
  if (!raw || !tag) return raw
  try {
    const url = new URL(raw)
    if (!/(^|\.)amazon\.com$/.test(url.hostname)) return raw
    url.searchParams.set('tag', tag)
    return url.toString()
  } catch {
    return raw
  }
}
