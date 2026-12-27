import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.local/**'] },
    watch: { ignored: ['**/.local/**', '**/tests/screenshots/**'] },
  },
  preview: { host: '127.0.0.1' },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'engine-core', test: /three[\\/]build[\\/]three\.core/ },
            { name: 'webgpu', test: /three[\\/]build[\\/]three\.webgpu/ },
            { name: 'loaders', test: /three[\\/]examples[\\/]jsm[\\/](loaders|libs)/ },
          ],
        },
      },
    },
  },
})
