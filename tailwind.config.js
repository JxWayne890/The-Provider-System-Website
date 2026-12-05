/** @type {import('tailwindcss').Config} */
// Dark cinematic theme. Legacy token names (primary, background, dark, muted…) are
// remapped so the 40+ existing SEO pages inherit the new look; see the
// "theme bridge" block at the bottom of src/index.css for the few bg-* fixes.
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // new system
        ink: '#05060A',
        coal: '#0A0C13',
        slate: '#11141E',
        bone: '#EEF0F6',
        fog: '#8C93A6',
        ember: '#FF6A1A',
        sun: '#FF9F1C',
        flare: '#FFC46B',
        // legacy names → dark-theme meanings
        primary: '#EEF0F6',
        background: '#05060A',
        dark: '#EEF0F6',
        muted: '#8C93A6',
        accent: '#FF8A3D',
        sand: '#0C0F18',
        sky: '#111726',
        teal: '#47D7C9',
      },
      fontFamily: {
        heading: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        drama: ['"Instrument Serif"', 'Georgia', 'serif'],
        data: ['"Geist Mono"', 'ui-monospace', 'monospace'],
        // the original logo keeps its original typefaces
        'logo-serif': ['"DM Serif Display"', 'serif'],
        'logo-sans': ['"Space Grotesk"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 0 rgba(255,255,255,0.04) inset, 0 30px 80px -40px rgba(0,0,0,0.8)',
        lift: '0 40px 120px -40px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(255,138,61,0.35), 0 10px 50px -10px rgba(255,106,26,0.55)',
      },
      maxWidth: {
        reading: '46rem',
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        caret: { '0%,49%': { opacity: '1' }, '50%,100%': { opacity: '0' } },
        rise: { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'none' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        'pulse-ring': { '0%': { transform: 'scale(.8)', opacity: '.8' }, '100%': { transform: 'scale(2.4)', opacity: '0' } },
      },
      animation: {
        marquee: 'marquee 45s linear infinite',
        caret: 'caret 1s steps(1) infinite',
        rise: 'rise .7s cubic-bezier(.2,.7,.2,1) both',
        'spin-slow': 'spin-slow 22s linear infinite',
        'pulse-ring': 'pulse-ring 1.8s cubic-bezier(.2,.6,.3,1) infinite',
      },
    },
  },
  plugins: [],
}
