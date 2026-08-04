/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Design System Colors from Stitch
        surface: {
          DEFAULT: '#f7f9fb',
          dim: '#d8dadc',
          bright: '#f7f9fb',
          container: {
            lowest: '#ffffff',
            low: '#f2f4f6',
            DEFAULT: '#eceef0',
            high: '#e6e8ea',
            highest: '#e0e3e5',
          },
          variant: '#e0e3e5',
        },
        primary: {
          DEFAULT: '#0F172A',
          foreground: '#ffffff',
          container: '#131b2e',
          onContainer: '#7c839b',
          fixed: '#dae2fd',
          fixedDim: '#bec6e0',
          onFixed: '#131b2e',
          onFixedVariant: '#3f465c',
        },
        secondary: {
          DEFAULT: '#0058be',
          foreground: '#ffffff',
          container: '#2170e4',
          onContainer: '#fefcff',
          fixed: '#d8e2ff',
          fixedDim: '#adc6ff',
          onFixed: '#001a42',
          onFixedVariant: '#004395',
        },
        tertiary: {
          DEFAULT: '#000000',
          foreground: '#ffffff',
          container: '#002113',
          onContainer: '#009668',
          fixed: '#6ffbbe',
          fixedDim: '#4edea3',
          onFixed: '#002113',
          onFixedVariant: '#005236',
        },
        error: {
          DEFAULT: '#ba1a1a',
          foreground: '#ffffff',
          container: '#ffdad6',
          onContainer: '#93000a',
        },
        // Semantic colors
        success: '#10b981',
        warning: '#f59e0b',
        info: '#3b82f6',
        // Tailwind CSS variables for shadcn compatibility
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
      },
      borderRadius: {
        sm: '0.125rem',
        DEFAULT: '0.25rem',
        md: '0.375rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        xxl: '48px',
        huge: '64px',
      },
      boxShadow: {
        card: '0 4px 6px rgba(0,0,0,0.07)',
        dropdown: '0 10px 15px rgba(0,0,0,0.1)',
        glow: '0 0 0 2px rgba(59, 130, 246, 0.2)',
      },
    },
  },
  plugins: [],
}
