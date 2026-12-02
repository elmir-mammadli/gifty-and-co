/**
 * Resize a Storyblok asset through its image service.
 * Other hosts (e.g. Amazon product images) are returned untouched.
 */
export function sbImage(url: string | undefined | null, width: number, height = 0, quality = 75) {
  if (!url) return ''
  if (!url.includes('a.storyblok.com')) return url
  return `${url}/m/${width}x${height}/smart/filters:quality(${quality})`
}
