import {defineConfig} from 'vite'
export default defineConfig({
 build:{assetsInlineLimit:100000,chunkSizeWarningLimit:800},
 base:'./'
})
