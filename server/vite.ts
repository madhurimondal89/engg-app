import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer, createLogger } from "vite";
import { type Server } from "http";
import viteConfig from "../vite.config";
import { nanoid } from "nanoid";

const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  console.log(`${formattedTime} [${source}] ${message}`);
}

export function injectDynamicSeo(html: string, rawUrl: string): string {
  const cleanPath = rawUrl.split('?')[0].replace(/\/+$/, '') || '/';
  const DOMAIN = 'https://engineering.calculatorfree.in';
  let title = 'Engineering SuperHub - Free 180+ Multi-Discipline Engineering Calculators & Simulators';
  let desc = 'World-class free multi-discipline engineering calculator suite. Solve 180+ calculations for Electrical, Mechanical, Civil, Fluid Mechanics, Thermodynamics, and Math with interactive 2D SFD/BMD, Mohr\'s Circle, AC Phasors, Steam Tables & IEEE/ASME compliant PDF reports.';

  const parts = cleanPath.split('/').filter(Boolean);
  if (parts.length === 1 && parts[0] === 'calculators') {
    title = 'All Engineering Calculators & Simulators | Engineering SuperHub';
    desc = 'Explore 180+ free online engineering calculators across Electrical, Mechanical, Civil, Fluid, and Thermodynamics disciplines.';
  } else if (cleanPath === '/calculators/factor-calculator' || cleanPath === '/calculators/factor') {
    title = 'Factor Calculator - Prime Factors, Factor Pairs & GCF/LCM | Engineering SuperHub';
    desc = 'Free online Factor Calculator. Find all positive and negative factors, prime factorization tree, factor pairs, GCF, LCM, and quadratic polynomial factoring with instant step-by-step mathematical solutions.';
  } else if (cleanPath === '/calculators/beam-visualizer') {
    title = 'Beam SFD & BMD Visualizer - Interactive 2D Simulation Studio | Engineering SuperHub';
    desc = 'Interactive 2D beam deflection, shear force diagram (SFD), and bending moment diagram (BMD) simulator with point loads and distributed loads.';
  } else if (cleanPath === '/calculators/mohrs-circle') {
    title = 'Mohr\'s Circle 2D Stress Tensor Studio | Engineering SuperHub';
    desc = 'Compute principal stresses, maximum shear stress, and orientation angle with interactive 2D Mohr\'s circle graphical rendering.';
  } else if (cleanPath === '/calculators/phasor-visualizer') {
    title = '3-Phase AC Phasor & Waveforms Studio | Engineering SuperHub';
    desc = 'Interactive 3-phase alternating current phasor diagram and sine waveform generator for power systems engineering.';
  } else if (parts.length === 2 && parts[0] === 'calculators') {
    const disc = parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
    title = `${disc} Engineering Calculators & Simulators | Engineering SuperHub`;
    desc = `Comprehensive ${disc} engineering calculations, formulas, 2D visualizers, and standard IEEE / ASME / IS verified tools.`;
  } else if (parts.length >= 3 && parts[0] === 'calculators') {
    const disc = parts[1].charAt(0).toUpperCase() + parts[1].slice(1);
    const calcName = parts[2].split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    title = `${calcName} Calculator - ${disc} Engineering Suite | Engineering SuperHub`;
    desc = `Free online ${parts[2].replace(/-/g, ' ')} calculator. Compute with step-by-step engineering formulas, governing equations, unit conversions, and IEEE/ASME verified calculation reports.`;
  }

  const canonicalUrl = `${DOMAIN}${cleanPath === '/' ? '/' : cleanPath}`;

  // Replace SEO meta tags dynamically
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);
  html = html.replace(/<meta name="title" content="[^"]*"/i, `<meta name="title" content="${title}"`);
  html = html.replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${desc}"`);
  html = html.replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${canonicalUrl}"`);
  html = html.replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${title}"`);
  html = html.replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${desc}"`);
  html = html.replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${canonicalUrl}"`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${title}"`);
  html = html.replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${desc}"`);
  html = html.replace(/<meta name="twitter:url" content="[^"]*"/i, `<meta name="twitter:url" content="${canonicalUrl}"`);

  return html;
}

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as true,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
    server: serverOptions,
    appType: "custom",
  });

  // Prevent browser from caching ANY response in dev mode
  app.use((_req, res, next) => {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store',
    });
    next();
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html",
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`,
      );
      template = injectDynamicSeo(template, url);
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath = path.resolve(import.meta.dirname, "public");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`,
    );
  }

  app.use(
    express.static(distPath, {
      maxAge: "1d",
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`) || filePath.includes("/assets/")) {
          // Hashed static JS/CSS assets can be cached for 1 year
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        } else if (filePath.endsWith(".html")) {
          // HTML should always revalidate so users get immediate updates
          res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
        }
      },
    }),
  );

  // fall through to index.html if the file doesn't exist, injecting dynamic SEO metadata
  app.use("*", async (req, res) => {
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    try {
      const htmlPath = path.resolve(distPath, "index.html");
      let html = await fs.promises.readFile(htmlPath, "utf-8");
      html = injectDynamicSeo(html, req.originalUrl);
      res.status(200).set({ "Content-Type": "text/html" }).send(html);
    } catch {
      res.sendFile(path.resolve(distPath, "index.html"));
    }
  });
}
