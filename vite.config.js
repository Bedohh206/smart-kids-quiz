import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from 'vite-plugin-pwa';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import EducationalOverview from "./src/components/EducationalOverview.js";
import SubjectDirectory from "./src/components/SubjectDirectory.js";
import { educationalOverviews } from "./src/data/educationalOverviews.js";

function staticOverviewPages() {
  let outputDirectory;
  let publicDirectory;
  let isBuild;
  const routeFor = (topic) =>
    topic === "learn" ? "/learn" : topic === "mini-games" ? "/play/mini-games" : `/quiz/${topic}`;
  const routes = new Set(Object.keys(educationalOverviews).map(routeFor));
  return {
    name: "static-educational-overviews",
    apply(_config, { command, isPreview }) {
      return command === "build" || isPreview;
    },
    configResolved(config) {
      outputDirectory = resolve(config.root, config.build.outDir);
      publicDirectory = config.publicDir;
      isBuild = config.command === "build";
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url, "http://localhost");
        const route = url.pathname.replace(/\/$/, "");
        if (routes.has(route)) req.url = `${route}/index.html${url.search}`;
        next();
      });
    },
    closeBundle() {
      if (!isBuild) return;
      const shell = readFileSync(resolve(outputDirectory, "index.html"), "utf8");
      const root = '<div id="root"></div>';
      if (!shell.includes(root)) throw new Error("Cannot generate overview pages: app root not found.");
      if (!/<title>[^<]*<\/title>/.test(shell)) {
        throw new Error("Cannot generate overview pages: title tag not found.");
      }

      const escapeAttribute = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
      const replaceTag = (html, pattern, value) => {
        if (!pattern.test(html)) throw new Error("Cannot generate overview pages: SEO tag not found.");
        return html.replace(pattern, (_, prefix, original) =>
          `${prefix}${escapeAttribute(value)}" data-seo-default="${original}"`
        );
      };

      for (const [topic, content] of Object.entries(educationalOverviews)) {
        const path = routeFor(topic);
        const label = content.title.replace(/^(Explore|Discover) /, "");
        const continent = content.title.startsWith("Discover ");
        const title = topic === "learn" ? "Learn for Kids | Smart Kids Quiz"
          : topic === "mini-games" ? "Smart Kids Quiz - Mini-Games"
          : `${label} Quiz for Kids | Smart Kids Quiz`;
        const description = topic === "learn"
          ? "Content-rich educational guides for kids: math, english, and science with examples and explanations."
          : topic === "mini-games" ? content.intro
          : continent
            ? `Explore ${label} with kid-friendly quizzes about geography, nature, culture, and history.`
            : `Practice ${label} with fun, age-appropriate quiz questions and interactive learning activities for kids.`;
        const url = `https://smartkidsquiz.app${path}`;
        const markup = renderToStaticMarkup(React.createElement(EducationalOverview, { topic }));
        let html = shell.replace(root, `${root}<div id="static-educational-overview">${markup}</div>`);
        html = html.replace(/<title>([^<]*)<\/title>/, (_, original) =>
          `<title data-seo-default="${original}">${escapeAttribute(title)}</title>`
        );
        html = replaceTag(html, /(<meta name="description" content=")([^"]*)"/, description);
        html = replaceTag(html, /(<meta property="og:title" content=")([^"]*)"/, title);
        html = replaceTag(html, /(<meta property="og:description" content=")([^"]*)"/, description);
        html = replaceTag(html, /(<meta property="og:url" content=")([^"]*)"/, url);
        html = replaceTag(html, /(<meta name="twitter:title" content=")([^"]*)"/, title);
        html = replaceTag(html, /(<meta name="twitter:description" content=")([^"]*)"/, description);
        html = replaceTag(html, /(<link rel="canonical" href=")([^"]*)"/, url);
        const destination = resolve(outputDirectory, `.${path}`, "index.html");
        mkdirSync(dirname(destination), { recursive: true });
        writeFileSync(destination, html);
      }

      const directory = renderToStaticMarkup(React.createElement(SubjectDirectory));
      writeFileSync(
        resolve(outputDirectory, "index.html"),
        shell.replace(root, `${root}<div id="static-home-directory">${directory}</div>`)
      );

      const redirectsPath = publicDirectory && resolve(publicDirectory, "_redirects");
      const existingRedirects = redirectsPath && existsSync(redirectsPath)
        ? readFileSync(redirectsPath, "utf8")
        : "";
      const redirects = [...routes].map((route) => `${route} ${route}/index.html 200!`).join("\n");
      writeFileSync(resolve(outputDirectory, "_redirects"), `${redirects}\n${existingRedirects}`);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['robots.txt'],
      manifest: {
        name: 'Smart Kids Quiz',
        short_name: 'Kids Quiz',
        description: 'Fun and educational quiz game for kids! Learn Math, Science, Geography, History, and more.',
        theme_color: '#4CAF50',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/assets/favicon/favicon.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any maskable'
          },
          {
            src: '/assets/favicon/favicon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      }
    }),
    staticOverviewPages()
  ],
  base: "/",
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      }
    }
  },
  server: {
    port: 3005,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      }
    }
  },
  cacheDir: './.vite'
});
