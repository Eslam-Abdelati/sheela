import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        tailwindcss()
    ],
    server: {
        proxy: {
            '/api': {
                target: 'https://shuhnety-ricmf.ondigitalocean.app',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ''),
            },
            // ngrok backend (local testing) - proxied to avoid browser CORS errors
            '/ngrok-api': {
                target: 'https://healthy-salmon-darling.ngrok-free.app',
                changeOrigin: true,
                secure: true,
                headers: { 'ngrok-skip-browser-warning': 'true' },
                rewrite: (path) => path.replace(/^\/ngrok-api/, ''),
            }
        }
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
});
