import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{target:'es2022',assetsInlineLimit:0,rollupOptions:{output:{manualChunks(id){if(id.includes('/node_modules/three/'))return 'three-runtime'}}}}});
