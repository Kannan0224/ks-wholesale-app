import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

export const KsWholesalePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#f4f8ff',
      100: '#e8f0fe',
      200: '#c5dafc',
      300: '#93bbf9',
      400: '#5593f6',
      500: '#1a6df4',
      600: '#1558c9',
      700: '#1146a3',
      800: '#0f3a85',
      900: '#0d2e69',
      950: '#081d45',
    },
    colorScheme: {
      light: {
        surface: {
          0: '#ffffff',
          50: '#f6f8fc',
          100: '#f4f8ff',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
        primary: {
          color: '{primary.500}',
          contrastColor: '#ffffff',
          hoverColor: '{primary.600}',
          activeColor: '{primary.700}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.600}',
          focusColor: '{primary.700}',
        },
      },
    },
  },
});
