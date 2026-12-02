/**
 * Design tokens for Gifty & Co.
 * White page, black ink, one wrapping-paper yellow ("sun") for big blocks,
 * and a set of flat tints used to colour-code interests.
 */
module.exports = {
  // Nuxt's Tailwind module scans components, pages and layouts on its own;
  // the Storyblok blocks live outside those folders.
  content: ['./storyblok/**/*.vue'],
  theme: {
    extend: {
      colors: {
        ink: '#141414',
        muted: '#5E5E58',
        line: '#E3E1DA',
        mist: '#F4F3EF',
        sun: { DEFAULT: '#F6B928', dark: '#E0A411' },
        berry: '#D12B4A',
        sky: '#C5E4F3',
        mint: '#C9E8D3',
        blush: '#F8D0D9',
        sand: '#ECE2CF',
        lilac: '#DCD5F3'
      },
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Hanken Grotesk"', 'system-ui', 'sans-serif']
      },
      maxWidth: {
        site: '1320px'
      },
      screens: {
        xs: '414px',
        sm: '640px',
        md: '868px',
        lg: '1024px',
        xl: '1280px',
        rD: '1360px',
        '2rD': '1440px',
        xxl: '1600px',
        '3xl': '1920px'
      }
    }
  }
}
