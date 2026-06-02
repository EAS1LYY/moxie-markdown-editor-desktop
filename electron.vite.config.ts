import { resolve } from 'path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'electron/main.ts')
        }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'electron/preload.ts')
        }
      }
    }
  },
  renderer: {
    root: '.',
    build: {
      rollupOptions: {
        input: {
          index: resolve(__dirname, 'index.html')
        },
        output: {
          manualChunks: {
            mermaid: ['mermaid', '@xz-summer/milkdown-mermaid'],
            katex: ['katex'],
            codemirror: ['@codemirror/view', '@codemirror/state', '@codemirror/language', '@codemirror/language-data', '@lezer/highlight'],
            milkdown: ['@milkdown/kit'],
          }
        }
      },
      minify: 'esbuild',
      cssCodeSplit: true,
    },
    plugins: [react()],
    define: {
      __VUE_OPTIONS_API__: 'true',
      __VUE_PROD_DEVTOOLS__: 'false',
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
    },
    optimizeDeps: {
      include: ['mermaid', '@xz-summer/milkdown-mermaid']
    }
  }
})
