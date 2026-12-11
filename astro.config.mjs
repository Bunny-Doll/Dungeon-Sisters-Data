import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    site: 'https://bunny-doll.github.io',
    base: '/Dungeon-Sisters-Data',
    vite: {
        plugins: [tailwindcss()]
    }
});