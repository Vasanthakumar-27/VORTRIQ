import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // VORTRIQ Brand Colors - VIBRANT Warm Palette
        // Navy Blue #0F4C81 - Primary (Brighter for visibility)
        primary: {
          50: '#e6f3ff',
          100: '#cce7ff',
          200: '#99cfff',
          300: '#4da8ff',
          400: '#2196F3', // Bright Blue for visibility
          500: '#1565C0', // Vibrant Navy
          600: '#0F4C81', // Original Navy
          700: '#0d4070',
          800: '#0b345e',
          900: '#09284c',
          950: '#040f22',
        },
        // Sage Green - MORE VIBRANT
        secondary: {
          50: '#f5f9f0',
          100: '#e8f5db',
          200: '#d4e8b8',
          300: '#b8d98a',
          400: '#9ACD32', // Vibrant Yellow-Green
          500: '#7CB342', // Bright Sage
          600: '#689F38',
          700: '#558B2F',
          800: '#33691E',
          900: '#1B5E20',
          950: '#0d3010',
        },
        // Rosy/Coral - MORE VIBRANT
        accent: {
          50: '#fff5f3',
          100: '#ffe4e0',
          200: '#ffccc4',
          300: '#ffa99c',
          400: '#FF7F7F', // Bright Coral Pink
          500: '#F06292', // Vibrant Rose
          600: '#EC407A',
          700: '#D81B60',
          800: '#AD1457',
          900: '#880E4F',
          950: '#4a0728',
        },
        // Beige/Gold - MORE VIBRANT
        beige: {
          50: '#FFFDE7',
          100: '#FFF9C4',
          200: '#FFF59D', // Bright Lemon
          300: '#FFF176',
          400: '#FFEE58', // Vibrant Yellow
          500: '#FFEB3B',
          600: '#FDD835',
          700: '#FBC02D',
          800: '#F9A825',
          900: '#F57F17',
          950: '#8c4a0e',
        },
        // Dark shades - slightly warmer
        dark: {
          50: '#fafaf8',
          100: '#f5f5f0',
          200: '#eeece5',
          300: '#ddd9cd',
          400: '#b5ad9e',
          500: '#8a8175',
          600: '#6b6359',
          700: '#4a443d',
          800: '#2a2622',
          900: '#1a1815',
          950: '#0c0b0a',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'gradient': 'gradient 6s ease infinite',
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-in': 'slideIn 0.5s ease-out forwards',
      },
      keyframes: {
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.8' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 25px rgba(33, 150, 243, 0.5)' },
          '50%': { boxShadow: '0 0 50px rgba(33, 150, 243, 0.7)' },
        },
        fadeIn: {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(-20px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
