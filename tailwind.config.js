/**
 * Design tokens for Fox & Ribbon
 * White page, plum ink, and the logo colours, each with one role.
 */
module.exports = {
  // Nuxt's Tailwind module scans components, pages and layouts on its own;
  // the Storyblok blocks live outside those folders.
  content: ['./storyblok/**/*.vue'],
  theme: {
    extend: {
      /**
       * Brand colours come from the fox logo: orange fur, pink bow, plum ink, cream.
       *   sun   (orange) = the brand itself: hero blocks, highlights, active state
       *   berry (pink)   = saving: hearts and the shortlist
       *   sky   (gold)   = time: occasions, dates and the gift calendar
       *   leaf  (green)  = confirmation: "saved", "copied", how-it-works
       * DEFAULT is the logo colour (use as a background with ink text),
       * `ink` is a darker shade that is readable as text on white,
       * `tint` is a pale surface.
       */
      colors: {
        ink: '#2A1A24',
        muted: '#6B5A62',
        line: '#E9DFD6',
        mist: '#FAF3EC',
        sun: { DEFAULT: '#F2852B', dark: '#DB7016', ink: '#A24A08', tint: '#FFEAD3' },
        berry: { DEFAULT: '#E41756', ink: '#B3103F', tint: '#FBD9E3' },
        sky: { DEFAULT: '#FFC857', ink: '#7A5600', tint: '#FFF1CC' },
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
