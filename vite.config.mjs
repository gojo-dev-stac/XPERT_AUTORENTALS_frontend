// Keep the supplied build preset intact. Mount the production handlers in Vite too.
import { mergeConfig } from 'vite';
import preset from './vite.config.ts';
import { siteMiddleware, sitemap } from './server/http.ts';

function wireServer(server) {
  server.middlewares.use(siteMiddleware());
}

export default mergeConfig(preset, {
  plugins: [
    {
      name: 'xpert-enquiries',
      configureServer: wireServer,
      configurePreviewServer: wireServer,
      generateBundle() {
        if (process.env.SITE_URL) {
          const origin = new URL(process.env.SITE_URL).origin;
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(origin) });
        }
      },
    },
  ],
});
