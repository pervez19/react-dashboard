import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content-Security-Policy for the built site: only our own scripts run, and data can only be sent to our API, so an
 * injected script can neither load nor send a token elsewhere. Not in dev: Vite's hot reload needs inline scripts.
 * The host must also send "frame-ancestors 'none'" as a real header; browsers ignore it in a <meta> tag.
 */
function contentSecurityPolicy(): Plugin {
  let apiOrigin = '';
  return {
    name: 'content-security-policy',
    apply: 'build',
    configResolved(config) {
      apiOrigin = new URL(config.env.VITE_API_BASE_URL as string).origin;
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: {
          'http-equiv': 'Content-Security-Policy',
          content: [
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' 'unsafe-inline'", // MUI/Emotion injects <style> tags
            "img-src 'self' data:",
            "font-src 'self' data:",
            `connect-src 'self' ${apiOrigin}`,
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; '),
        },
        injectTo: 'head-prepend',
      },
    ],
  };
}

export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  server: { 
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: [
        'provided-payments-smaller-gardens.trycloudflare.com'
    ],
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        // Long-lived vendor chunks cache well across app deploys.
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
          state: ['@reduxjs/toolkit', 'react-redux', 'axios'],
        },
      },
    },
  },
});
