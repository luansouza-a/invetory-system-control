/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        appBlue: {
          DEFAULT: '#0082c9',
          light: '#339bcf',
          dark: '#006196',
        },
        appOrange: {
          DEFAULT: '#f2a100',
          light: '#f5b433',
          dark: '#b57800',
        },
        appGreen: {
          DEFAULT: '#009639',
          light: '#33ab61',
          dark: '#00702b',
        }
      }
    },
  },
  plugins: [],
}
