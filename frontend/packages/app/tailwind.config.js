/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', '../design-system/src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
  safelist: [
    'border-l-green-400',
    'border-l-green-500',
    'border-l-orange-400',
    'border-l-orange-500',
    'border-l-red-400',
    'border-l-red-500',
    'border-l-blue-400',
    'border-l-blue-500',
  ],
};
