import type { Config } from 'tailwindcss';
import { colors } from './src/theme/colors';

const kebab = (value: string) => value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        Object.keys(colors).map((key) => [kebab(key), `var(--olea-${kebab(key)})`]),
      ),
      fontFamily: {
        sans: ['Poppins', 'sans-serif'],
        display: ['Lora', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
