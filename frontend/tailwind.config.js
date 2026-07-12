/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        galaxy: {
          bg: '#030014',
          card: 'rgba(10, 5, 30, 0.45)',
          border: 'rgba(139, 92, 246, 0.15)',
          glow: '#8b5cf6',
          neon: '#a78bfa',
          cyan: '#22d3ee',
          pink: '#ec4899',
        }
      },
      backgroundImage: {
        'galaxy-gradient': 'radial-gradient(ellipse at top, #090514, #030014)',
        'neon-gradient': 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)',
        'cyber-grid': 'radial-gradient(circle at center, rgba(139, 92, 246, 0.1) 1px, transparent 1px)',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'galaxy-spin': 'spin 120s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: 0.6, transform: 'scale(1)' },
          '50%': { opacity: 0.9, transform: 'scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      },
      boxShadow: {
        'neon-indigo': '0 0 15px rgba(99, 102, 241, 0.35)',
        'neon-purple': '0 0 20px rgba(168, 85, 247, 0.4)',
        'neon-cyan': '0 0 15px rgba(6, 182, 212, 0.35)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.5)',
      },
      backdropBlur: {
        'glass': '12px',
      }
    },
  },
  plugins: [],
}
