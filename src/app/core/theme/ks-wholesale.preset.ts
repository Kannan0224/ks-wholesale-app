import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

export const KsWholesalePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f0f6fb',
      100: '#ddecf6',
      200: '#c0ddec',
      300: '#94c5df',
      400: '#61a6cd',
      500: '#0F4C81', // KS Brand Primary
      600: '#0d4272',
      700: '#0a3258', // KS Primary Dark
      800: '#0a2a48',
      900: '#0d243b',
      950: '#081726'
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#F5F7FA', // KS Canvas Background
          100: '#f1f5f9',
          200: '#E2E8F0', // KS Border
          300: '#CBD5E1', // KS Border Input
          400: '#94A3B8', // KS Text Muted
          500: '#64748B', // KS Text Secondary
          600: '#475569',
          700: '#334155',
          800: '#1E293B', // KS Text Primary
          900: '#0f172a',
          950: '#020617'
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.700}',
          activeColor: '{primary.800}'
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.700}',
          focusColor: '{primary.800}'
        }
      }
    }
  }
});
