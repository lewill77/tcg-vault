import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
    build: {
        target: 'esnext',
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                yugioh: resolve(__dirname, 'yugioh.html'),
                lorcana: resolve(__dirname, 'lorcana.html'),
                pokemon: resolve(__dirname, 'pokemon.html')
            }
        }
    }
});
