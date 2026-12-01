import fs from "fs";
import path from "path";

const DOMAIN = "https://engineering.calculatorfree.in";

const DISCIPLINES: Record<
  string,
  { label: string; standards: string; summary: string; methodology: string; applications: string }
> = {
  electrical: {
    label: "Electrical & Electronics Engineering",
    standards: "IEEE C57, IEC 60076, IEC 60364, NEC, AS/NZS 3008",
    summary:
      "Solve cable sizing, voltage drop, transformer Tan Delta, oil BDV, DGA, induction motor torque-slip, solar PV array sizing, short-circuit MVA, and AC circuit analysis.",
    methodology:
      "Electrical calculations apply steady-state phasor equations, thermal ampacity derating factors, symmetrical fault impedance matrices, and IEEE/IEC insulation diagnostic thresholds to ensure safe conductor and switchgear selection.",
    applications:
      "Used by power systems engineers, substation commissioning teams, MEP designers, and electrical contractors for industrial distribution networks, solar PV plants, and motor control centers.",
  },
  mechanical: {
    label: "Mechanical Engineering",
    standards: "ASME Section VIII, ISO 281, AGMA, Shigley Machine Design",
    summary:
      "Compute beam SFD/BMD, Mohr's circle principal stresses, pressure vessel shell thickness, spur/helical gear ratings, shaft torsion, and helical spring design.",
    methodology:
      "Mechanical solvers evaluate Euler-Bernoulli beam bending moments, 2D stress tensor invariants, ASME Boiler and Pressure Vessel Code wall-thickness criteria, and AGMA contact/bending fatigue safety factors.",
    applications:
      "Applied in structural machinery design, rotating equipment sizing, pressure vessel fabrication, automotive drivetrain analysis, and aerospace component stress verification.",
  },
  civil: {
    label: "Civil & Structural Engineering",
    standards: "IS 456, IS 1893, ACI 318, AISC 360",
    summary:
      "Design reinforced concrete (RCC) beams and columns, steel I-beam section modulus, Terzaghi soil bearing capacity, M20/M25 concrete mix proportions, and retaining walls.",
    methodology:
      "Structural solvers implement limit-state design checks for flexural capacity, shear reinforcement spacing, Terzaghi ultimate bearing capacity factors, and volumetric concrete batching ratios.",
    applications:
      "Essential for structural consultants, site engineers, geotechnical analysts, and quantity surveyors working on residential, commercial, bridge, and foundation projects.",
  },
  fluid: {
    label: "Fluid Mechanics & Hydraulics",
    standards: "ASME MFC, Crane TP-410, Colebrook-White, Manning",
    summary:
      "Calculate Reynolds number, Darcy-Weisbach pipe friction head loss, Manning's open-channel flow, centrifugal pump NPSH, and orifice/venturi discharge.",
    methodology:
      "Hydraulic models solve the Colebrook-White implicit friction factor equation, Bernoulli energy balance with minor fitting losses, and Net Positive Suction Head margins to prevent pump cavitation.",
    applications:
      "Used across water supply pipelines, wastewater treatment channels, chemical process piping, HVAC chilled-water loops, and municipal stormwater drainage design.",
  },
  thermodynamics: {
    label: "Thermodynamics & Heat Transfer",
    standards: "IAPWS-IF97, ASHRAE Fundamentals, TEMA",
    summary:
      "Evaluate saturated and superheated steam tables, psychrometric air properties, HVAC duct sizing, LMTD/NTU heat exchangers, and conduction/convection rates.",
    methodology:
      "Thermodynamic engines use IAPWS-IF97 steam state formulations, moist-air psychrometric enthalpy relations, Log Mean Temperature Difference (LMTD) correction factors, and equal-friction duct sizing.",
    applications:
      "Relied upon by thermal power plant engineers, HVAC system designers, refrigeration specialists, and process heat-exchanger engineers.",
  },
  math: {
    label: "Engineering Mathematics & Solvers",
    standards: "Symbolic Algebra, Linear Algebra, Numerical Methods",
    summary:
      "Solve prime factorizations, GCF/LCM, polynomial factoring, matrix determinants and eigenvalues, differential equations, unit conversions, and 2D function graphing.",
    methodology:
      "Mathematical modules perform exact integer factorization, Gaussian elimination for linear systems, Runge-Kutta numerical ODE integration, and dimensional SI/Imperial unit conversions.",
    applications:
      "Supports engineering students, researchers, and analysts solving symbolic algebra, control-system matrices, and applied calculus problems.",
  },
};

const STUDIOS: Record<string, { title: string; h1: string; desc: string }> = {
  "beam-visualizer": {
    title: "Beam SFD & BMD Visualizer | Engineering SuperHub",
    h1: "Beam SFD & BMD Visualizer (2D Structural Studio)",
    desc: "Interactive 2D beam deflection, shear force diagram (SFD), and bending moment diagram (BMD) simulator with point loads, UDL, and support reactions.",
  },
  "mohrs-circle": {
    title: "Mohr's Circle 2D Stress Tensor | Engineering SuperHub",
    h1: "Mohr's Circle 2D Stress Tensor Studio",
    desc: "Compute principal stresses, maximum shear stress, and principal orientation angles with interactive 2D Mohr's circle graphical rendering.",
  },
  "phasor-visualizer": {
    title: "3-Phase AC Phasor Studio | Engineering SuperHub",
    h1: "3-Phase AC Phasor & Waveforms Studio",
    desc: "Interactive 3-phase alternating current phasor diagram and sine waveform generator for balanced and unbalanced power systems engineering.",
  },
  "factor-calculator": {
    title: "Factor Calculator — Prime Factors & GCF | Engineering SuperHub",
    h1: "Factor Calculator & Prime Factorization Studio",
    desc: "Free online Factor Calculator. Find positive and negative factors, prime factorization trees, factor pairs, GCF, and LCM with step-by-step solutions.",
  },
};

interface RouteCatalog {
  validPaths: Set<string>;
  byDiscipline: Map<string, string[]>;
}

let cachedCatalog: RouteCatalog | null = null;

function loadCatalog(): RouteCatalog {
  if (cachedCatalog) return cachedCatalog;

  const validPaths = new Set<string>(["/", "/app", "/calculators"]);
  const byDiscipline = new Map<string, string[]>();

  for (const d of Object.keys(DISCIPLINES)) {
    validPaths.add(`/calculators/${d}`);
    byDiscipline.set(d, []);
  }
  for (const s of Object.keys(STUDIOS)) {
    validPaths.add(`/calculators/${s}`);
  }
  validPaths.add("/calculators/math/unit-solver");
  validPaths.add("/calculators/math/grapher");

  const candidates = [
    path.join(process.cwd(), "public", "sitemap.xml"),
    path.join(process.cwd(), "dist", "public", "sitemap.xml"),
  ];

  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const xml = fs.readFileSync(file, "utf8");
      const locRegex = /<loc>https:\/\/engineering\.calculatorfree\.in([^<]*)<\/loc>/g;
      let m: RegExpExecArray | null;
      while ((m = locRegex.exec(xml)) !== null) {
        const p = (m[1] || "/").replace(/\/+$/, "") || "/";
        validPaths.add(p);
        const parts = p.split("/").filter(Boolean);
        if (parts.length >= 3 && parts[0] === "calculators") {
          const disc = parts[1];
          const list = byDiscipline.get(disc) || [];
          if (!list.includes(p)) list.push(p);
          byDiscipline.set(disc, list);
        }
      }
      break;
    }
  }

  cachedCatalog = { validPaths, byDiscipline };
  return cachedCatalog;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSlug(slug: string): string {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function buildSsrBody(
  h1: string,
  desc: string,
  standards: string,
  methodology: string,
  applications: string,
  breadcrumbs: Array<{ name: string; href: string }>,
  relatedLinks: Array<{ name: string; href: string }>,
): string {
  const crumbHtml = breadcrumbs
    .map((b, i) =>
      i < breadcrumbs.length - 1
        ? `<a href="${escapeHtml(b.href)}">${escapeHtml(b.name)}</a>`
        : `<span>${escapeHtml(b.name)}</span>`,
    )
    .join(" / ");

  const disciplineLinks = Object.entries(DISCIPLINES)
    .map(
      ([id, info]) =>
        `<li><a href="/calculators/${id}">${escapeHtml(info.label)}</a> — ${escapeHtml(info.summary)}</li>`,
    )
    .join("");

  const studioLinks = Object.entries(STUDIOS)
    .map(([id, info]) => {
      const href = id === "factor-calculator" ? "/calculators/math/factor-calculator" : `/calculators/${id}`;
      return `<li><a href="${href}">${escapeHtml(info.h1)}</a> — ${escapeHtml(info.desc)}</li>`;
    })
    .join("");

  const relatedHtml =
    relatedLinks.length > 0
      ? `<section aria-label="Related Calculators" class="mt-6">
    <h2>Related Engineering Calculators</h2>
    <ul>${relatedLinks
      .map((l) => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.name)}</a></li>`)
      .join("")}</ul>
  </section>`
      : "";

  return `<main class="max-w-5xl mx-auto px-4 py-10 text-slate-900 dark:text-slate-100">
  <nav aria-label="Breadcrumb" class="text-sm text-slate-500 mb-4">${crumbHtml}</nav>
  <h1 class="text-3xl font-bold mb-4">${escapeHtml(h1)}</h1>
  <p class="text-base mb-4">${escapeHtml(desc)}</p>

  <section aria-label="Engineering Overview" class="mt-6">
    <h2>Engineering Methodology &amp; Governing Standards</h2>
    <p><strong>Applicable Standards:</strong> ${escapeHtml(standards)}</p>
    <p>${escapeHtml(methodology)}</p>
    <p>${escapeHtml(applications)}</p>
  </section>

  <section aria-label="How to Use" class="mt-6">
    <h2>How This Calculation Engine Works</h2>
    <ol>
      <li>Select your preferred unit system (SI Metric or US Customary / Imperial) before entering design parameters.</li>
      <li>Enter known boundary conditions, material properties, or load values into the validated input fields.</li>
      <li>Inspect real-time intermediate derivations, safety factor checks, and 2D graphical plots where applicable.</li>
      <li>Export a formal client-ready calculation dossier in PDF format complete with governing equations and compliance stamps.</li>
    </ol>
  </section>

  <section aria-label="Frequently Asked Questions" class="mt-6">
    <h2>Frequently Asked Questions</h2>
    <h3>Are calculations compliant with international engineering codes?</h3>
    <p>Yes. All solvers are formulated against published engineering standards including ${escapeHtml(standards)} with transparent equation documentation and unit-consistent derivations.</p>
    <h3>Can I switch between SI and Imperial units and export reports?</h3>
    <p>Yes. Every calculator supports instant unit conversion across SI and US Customary units and generates printable engineering calculation sheets with project metadata and reviewer sign-off blocks.</p>
  </section>

  ${relatedHtml}

  <section aria-label="Engineering Disciplines" class="mt-8">
    <h2>6 Core Engineering Discipline Hubs</h2>
    <ul>${disciplineLinks}</ul>
  </section>

  <section aria-label="Interactive Studios" class="mt-6">
    <h2>Interactive 2D Simulation Studios</h2>
    <ul>${studioLinks}</ul>
  </section>

  <footer class="mt-8 text-sm text-slate-500">
    <p>Part of the <a href="https://calculatorfree.in/">CalculatorFree</a> network: <a href="https://health-hub.calculatorfree.in/">Health Hub</a> | <a href="https://financialhub.calculatorfree.in/">Financial Hub</a> | <a href="/sitemap.xml">Sitemap</a> | <a href="/llms.txt">LLMs Index</a></p>
  </footer>
</main>`;
}

export function renderDynamicSeo(
  html: string,
  rawUrl: string,
): { status: number; html: string } {
  const cleanPath = rawUrl.split("?")[0].replace(/\/+$/, "") || "/";
  const catalog = loadCatalog();
  const isKnown = catalog.validPaths.has(cleanPath);

  if (!isKnown) {
    const title404 = "404 - Page Not Found | Engineering SuperHub";
    const desc404 =
      "The requested engineering calculator or page could not be found. Browse 180+ free calculators across 6 engineering disciplines.";
    let out = html
      .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title404}</title>`)
      .replace(/<meta name="title" content="[^"]*"/i, `<meta name="title" content="${title404}"`)
      .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${desc404}"`)
      .replace(/<meta name="robots" content="[^"]*"/i, `<meta name="robots" content="noindex, nofollow"`)
      .replace(/<meta name="googlebot" content="[^"]*"/i, `<meta name="googlebot" content="noindex, nofollow"`)
      .replace(/<meta name="bingbot" content="[^"]*"/i, `<meta name="bingbot" content="noindex, nofollow"`)
      .replace(/<link rel="canonical"[^>]*>/i, "");

    const body404 = `<main class="max-w-3xl mx-auto px-4 py-16 text-center">
  <h1 class="text-3xl font-bold mb-4">404 - Calculator Not Found</h1>
  <p class="mb-6">The requested URL does not match any calculator in Engineering SuperHub.</p>
  <nav><a href="/">Home</a> | <a href="/calculators">Browse All Calculators</a></nav>
</main>`;
    out = out.replace(`<div id="root"></div>`, `<div id="root">${body404}</div>`);
    return { status: 404, html: out };
  }

  let title = "Engineering SuperHub — 180+ Free Engineering Calculators";
  let desc =
    "Free 180+ engineering calculators for Electrical, Mechanical, Civil, Fluid, Thermodynamics, and Math with 2D SFD/BMD, Mohr's Circle, and IEEE/ASME reports.";
  let h1 = "Engineering SuperHub: 180+ Free Engineering Calculators & Visualizers";
  let standards = "IEEE C57, ASME Section VIII, IEC 60076, IS 456, ACI 318, IAPWS-IF97";
  let methodology =
    "Engineering SuperHub combines verified analytical solvers with interactive 2D simulation canvases for structural beams, stress tensors, AC phasors, fluid networks, and thermodynamic steam states.";
  let applications =
    "Built for practicing electrical, mechanical, civil, HVAC, and process engineers as well as university students preparing formal calculation sheets.";
  const breadcrumbs: Array<{ name: string; href: string }> = [{ name: "Home", href: "/" }];
  const relatedLinks: Array<{ name: string; href: string }> = [];

  const parts = cleanPath.split("/").filter(Boolean);
  if (cleanPath === "/calculators" || cleanPath === "/app") {
    title = "All Engineering Calculators | Engineering SuperHub";
    desc =
      "Explore 180+ free online engineering calculators across Electrical, Mechanical, Civil, Fluid Mechanics, Thermodynamics, and Engineering Mathematics.";
    h1 = "All Engineering Calculators & 2D Simulation Studios";
    breadcrumbs.push({ name: "Calculators", href: "/calculators" });
  } else if (parts.length === 2 && parts[0] === "calculators" && STUDIOS[parts[1]]) {
    const studio = STUDIOS[parts[1]];
    title = studio.title;
    desc = studio.desc;
    h1 = studio.h1;
    breadcrumbs.push({ name: "Calculators", href: "/calculators" });
    breadcrumbs.push({ name: studio.h1, href: cleanPath });
  } else if (parts.length === 2 && parts[0] === "calculators") {
    const discId = parts[1];
    const discInfo = DISCIPLINES[discId];
    const discName = discInfo ? discInfo.label : `${formatSlug(discId)} Engineering`;
    const candidateTitle = `${discName} Calculators | Engineering SuperHub`;
    title = candidateTitle.length <= 62 ? candidateTitle : `${formatSlug(discId)} Calculators | Engineering SuperHub`;
    desc = discInfo
      ? discInfo.summary
      : `Free ${discName} calculators, governing formulas, 2D visualizers, and IEEE, ASME, and IS standard verified calculation tools online.`;
    h1 = `${discName} Calculators`;
    if (discInfo) {
      standards = discInfo.standards;
      methodology = discInfo.methodology;
      applications = discInfo.applications;
    }
    breadcrumbs.push({ name: "Calculators", href: "/calculators" });
    breadcrumbs.push({ name: discName, href: cleanPath });

    const discTools = catalog.byDiscipline.get(discId) || [];
    for (const toolPath of discTools.slice(0, 15)) {
      const slug = toolPath.split("/").pop() || "";
      relatedLinks.push({ name: `${formatSlug(slug)} Calculator`, href: toolPath });
    }
  } else if (parts.length >= 3 && parts[0] === "calculators") {
    const discId = parts[1];
    const calcSlug = parts[2];
    const discInfo = DISCIPLINES[discId];
    const discLabel = discInfo ? discInfo.label : `${formatSlug(discId)} Engineering`;
    const calcLabel = formatSlug(calcSlug);
    const candidateTitle = `${calcLabel} Calculator | Engineering SuperHub`;
    title = candidateTitle.length <= 62 ? candidateTitle : `${calcLabel} Calculator`;
    desc = `Free ${calcSlug.replace(/-/g, " ")} calculator with step-by-step engineering formulas, governing equations, unit conversions, and IEEE/ASME verified reports.`;
    h1 = `${calcLabel} Calculator`;
    if (discInfo) {
      standards = discInfo.standards;
      methodology = `${calcLabel} solver applies ${discInfo.methodology.charAt(0).toLowerCase()}${discInfo.methodology.slice(1)}`;
      applications = discInfo.applications;
    }

    breadcrumbs.push({ name: "Calculators", href: "/calculators" });
    breadcrumbs.push({ name: discLabel, href: `/calculators/${discId}` });
    breadcrumbs.push({ name: h1, href: cleanPath });

    const discTools = catalog.byDiscipline.get(discId) || [];
    for (const toolPath of discTools) {
      if (toolPath !== cleanPath && relatedLinks.length < 10) {
        const slug = toolPath.split("/").pop() || "";
        relatedLinks.push({ name: `${formatSlug(slug)} Calculator`, href: toolPath });
      }
    }
  } else if (cleanPath === "/") {
    Array.from(catalog.byDiscipline.entries()).forEach(([discId, list]) => {
      for (const toolPath of list.slice(0, 2)) {
        const slug = toolPath.split("/").pop() || "";
        relatedLinks.push({
          name: `${formatSlug(slug)} (${formatSlug(discId)})`,
          href: toolPath,
        });
      }
    });
  }

  const canonicalUrl = `${DOMAIN}${cleanPath === "/" ? "/" : cleanPath}`;
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(desc);

  let out = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<meta name="title" content="[^"]*"/i, `<meta name="title" content="${safeTitle}"`)
    .replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${safeDesc}"`)
    .replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${canonicalUrl}"`)
    .replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${safeTitle}"`)
    .replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${safeDesc}"`)
    .replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${canonicalUrl}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${safeTitle}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${safeDesc}"`)
    .replace(/<meta name="twitter:url" content="[^"]*"/i, `<meta name="twitter:url" content="${canonicalUrl}"`);

  const ssrBody = buildSsrBody(
    h1,
    desc,
    standards,
    methodology,
    applications,
    breadcrumbs,
    relatedLinks,
  );
  out = out.replace(`<div id="root"></div>`, `<div id="root">${ssrBody}</div>`);

  return { status: 200, html: out };
}
