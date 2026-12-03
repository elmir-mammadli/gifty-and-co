/**
 * Product pictures by Amazon code, used when a gift has no picture in Storyblok.
 * A picture added in Storyblok always wins over these.
 */
export const productImages: Record<string, string> = {
  B0HJB76H2V: 'https://m.media-amazon.com/images/I/61UysjAXuXL._AC_SL1500_.jpg',
  B0FYR14JVY: 'https://m.media-amazon.com/images/I/817xaonDF5L._AC_SL1500_.jpg',
  B077MZ2MPW: 'https://m.media-amazon.com/images/I/717gHLGDGzL._AC_SL1200_.jpg',
  B0CTNWBT1Z: 'https://m.media-amazon.com/images/I/71kzInVwzgL._AC_SL1500_.jpg',
  B0GRHKNB12: 'https://m.media-amazon.com/images/I/61XhIMYcLAL._AC_SL1500_.jpg',
  B0F5BCN7NC: 'https://m.media-amazon.com/images/I/81wqiCi4lYL._AC_SL1500_.jpg',
  B078S4DWCT: 'https://m.media-amazon.com/images/I/71mP7jWqrXL._AC_SL1500_.jpg',
  B0DGPWFR3Y: 'https://m.media-amazon.com/images/I/81hkyexBMHL._AC_SL1500_.jpg'
}

export function productImage(url: string) {
  const asin = url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1]?.toUpperCase()
  return (asin && productImages[asin]) || ''
}
