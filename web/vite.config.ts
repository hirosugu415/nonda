import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' にしておくと GitHub Pages のリポジトリ名に関係なく動きます
export default defineConfig({
  base: './',
  plugins: [react()],
  // ../shared（worker と共通のコード）を開発サーバーから読めるように
  server: { fs: { allow: ['..'] } },
})
