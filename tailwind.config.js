/**
 * Design tokens for Fox & Ribbon
 * White page, black ink, and the four logo colours, each with one role.
 */
module.exports = {
  // Nuxt's Tailwind module scans components, pages and layouts on its own;
  // the Storyblok blocks live outside those folders.
  content: ['./storyblok/**/*.vue'],
  theme: {
    extend: {
      /**
       * Brand colours come straight from the four blades of the logo.
       * Each one has a single job, so colour always means something:
       *   sun   (yellow) = the brand itself: hero blocks, highlights, active state
       *   berry (red)    = saving: hearts and the shortlist
       *   sky   (cyan)   = time: occasions, dates and the gift calendar
       *   leaf  (green)  = confirmation: "saved", "copied", how-it-works
       * DEFAULT is the logo colour (use as a background with ink text),
       * `ink` is a darker shade that is readable as text on white,
       * `tint` is a pale surface.
       */
      colors: {
        ink: '#141414',
        muted: '#5E5E58',
        line: '#E3E1DA',
        mist: '#F4F3EF',
        sun: { DEFAULT: '#F2B426', dark: '#DDA016', ink: '#7A5600', tint: '#FCEFC9' },
        berry: { DEFAULT: '#E41756', ink: '#B3103F', tint: '#FBD9E3' },
        sky: { DEFAULT: '#32C6F2', ink: '#0A6688', tint: '#D6F2FC' },
        leaf: { DEFAULT: '#2CBD80', ink: '#12704A', tint: '#D5F2E5' }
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
