/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#111111',
        'on-primary': '#FFFFFF',
        accent: '#B45309',
        'on-accent': '#FFFFFF',
        'accent-container': '#FFEDE5',
        'on-accent-container': '#331200',
        surface: '#FAFAFA',
        'on-surface': '#111111',
        'on-surface-variant': '#6B7280',
        'surface-container': '#FFFFFF',
        'surface-container-low': '#F0F1F1',
        'surface-container-high': '#E5E2E1',
        outline: '#EAEAEA',
        'outline-variant': '#E2E2E2',
        success: '#15803D',
        'on-success': '#FFFFFF',
        error: '#BA1A1A',
        'on-error': '#FFFFFF',
      },
      fontFamily: {
        sans: ['PlusJakartaSans_400Regular'],
        medium: ['PlusJakartaSans_500Medium'],
        semibold: ['PlusJakartaSans_600SemiBold'],
        bold: ['PlusJakartaSans_700Bold'],
      },
      borderRadius: {
        sm: '8px',
        md: '12px',
        lg: '16px',
      },
    },
  },
  plugins: [],
};
