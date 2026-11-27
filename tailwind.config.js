/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,ts}'],
  theme: { extend: {
    colors: {
      appbg: '#101216', surface1: '#171B22', surface2: '#1D232C', surface3: '#252D38',
      surfacehover: '#303A47', border: '#303844', primary: '#F2F4F7', secondary: '#A5AFBC',
      muted: '#788493', accent: '#8B5CF6', accent2: '#22C7E8', success: '#36B37E',
      warning: '#E5A93D', danger: '#E45B65',
      deckA: '#8B5CF6', deckB: '#22C7E8', deckC: '#F59E0B', deckD: '#36B37E',
    },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'], mono: ['JetBrains Mono', 'ui-monospace', 'monospace'] },
  }},
  plugins: [],
}
