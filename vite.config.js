import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { registerApi } from './server/api.js'

/**
 * Les endpoints /api/* tournent dans le serveur Vite : la clé Claude et les
 * requêtes vers les pages carrière restent côté serveur (le navigateur ne peut
 * de toute façon pas lire le HTML d'un autre domaine).
 */
function apiPlugin(env) {
  return {
    name: 'job-finder-api',
    configureServer: (server) => registerApi(server, env),
    configurePreviewServer: (server) => registerApi(server, env),
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), apiPlugin(env)],
    server: { port: 5173, open: false },
  }
})
