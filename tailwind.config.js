/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        bg1: '#050505',
        bg2: '#0b0b0b',
        bg3: '#121212',
        bg4: '#181818',
        borderCustom: '#161616',
        borderCustom2: '#242424',
        accent: '#ffffff',
        accent2: '#e5e5e5',
        glow: 'rgba(255,255,255,0.08)',
        greenCustom: '#22d3a0',
        greenG: 'rgba(34,211,160,0.15)',
        textCustom: '#ffffff',
        textCustom2: '#a3a3a3',
        textCustom3: '#525252',
        dangerCustom: '#ff4444',
        warnCustom: '#ffaa00',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
        bengali: ['Noto Sans Bengali', 'sans-serif'],
        bengaliSerif: ['Noto Serif Bengali', 'serif'],
        siliguri: ['Hind Siliguri', 'sans-serif'],
        galada: ['Galada', 'cursive'],
        atma: ['Atma', 'cursive'],
        baloo: ['Baloo Da 2', 'cursive'],
        mitra: ['Mitra One', 'serif'],
      },
      borderRadius: {
        radius: '12px',
        radius2: '8px',
      }
    },
  },
  plugins: [],
}
