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
        // VORTRIQ Brand Colors - Chathams Blue & Korma Orange
        // Primary: Chathams Blue #0F4C81 - Trust, Depth, Professional
        primary: {
          50: '#e8f1f9',
          100: '#d1e3f3',
          200: '#a3c7e7',
          300: '#75abdb',
          400: '#3d8bc9',
          500: '#0F4C81', // Main Chathams Blue
          600: '#0d4272',
          700: '#0b3862',
          800: '#092e53',
          900: '#072444',
          950: '#041530',
        },
        // Secondary: Korma Orange #81440F - Warmth, Energy, Action
        secondary: {
          50: '#fef6ee',
          100: '#fdebda',
          200: '#fad4b0',
          300: '#f0b07a',
          400: '#d98a4a',
          500: '#81440F', // Main Korma Orange
          600: '#6e3a0d',
          700: '#5a300b',
          800: '#472609',
          900: '#341c07',
          950: '#1f1004',
        },
        // Accent: Beige-Orange blend for buttons
        accent: {
          50: '#fefcf7',
          100: '#fdf8ed',
          200: '#f9ecd5',
          300: '#f4ddb4',
          400: '#E8C496', // Warm Beige-Orange
          500: '#D4A574', // Rich Beige-Orange
          600: '#C08B54',
          700: '#A37243',
          800: '#865B35',
          900: '#6a482a',
          950: '#3d2817',
        },
        // Beige tones for backgrounds
        beige: {
          50: '#FEFDFB',
          100: '#FDF9F3',
          200: '#F5EDE0',
          300: '#E8DBC8',
          400: '#D4C4A8',
          500: '#BFA882',
          600: '#A08A62',
          700: '#7D6B4D',
          800: '#5C503C',
          900: '#3D352A',
          950: '#1f1a15',
        },
        // Dark shades - warm charcoal
        dark: {
          50: '#f7f6f5',
          100: '#edebe8',
          200: '#d9d5cf',
          300: '#bfb8ad',
          400: '#968c7d',
          500: '#6d6356',
          600: '#524a40',
          700: '#3a352f',
          800: '#252220',
          900: '#181614',
          950: '#0d0c0b',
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
          '0%, 100%': { opacity: '0.3' },
          '50%': { opacity: '0.6' },
        },
        'glow-pulse': {
          '0%, 100%': { boxShadow: '0 0 20px rgba(15, 76, 129, 0.4)' },
          '50%': { boxShadow: '0 0 40px rgba(15, 76, 129, 0.6)' },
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
