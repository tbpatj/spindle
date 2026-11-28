import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The Go server owns /api. In dev, Vite proxies to it so cookies stay same-origin.
const API_TARGET = process.env.API_TARGET ?? 'http://127.0.0.1:8080';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Static app shell served by Go. `200.html` is the fallback for every client route.
			adapter: adapter({ pages: 'build', fallback: '200.html', precompress: false })
		})
	],
	server: {
		host: '127.0.0.1', // Spotify only accepts loopback IPs (not "localhost") for http redirect URIs
		port: 5173,
		proxy: { '/api': { target: API_TARGET, changeOrigin: false } }
	}
});
