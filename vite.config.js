import {defineConfig} from 'vite'
import {english} from './english.js'
export default defineConfig(({mode})=>({
 plugins:mode==='english'?[english]:[],
 build:{assetsInlineLimit:100000,chunkSizeWarningLimit:800},
 base:'./'
}))
