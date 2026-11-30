import { useEffect } from 'react';

interface SeoProps {
  title?: string;
  description?: string;
  discipline?: string;
  calculator?: string;
  canonicalUrl?: string;
}

const PRODUCTION_DOMAIN = 'https://engineering.calculatorfree.in';
const DEFAULT_TITLE = 'Engineering SuperHub — 180+ Free Engineering Calculators';
const DEFAULT_DESC = 'Free 180+ engineering calculators for Electrical, Mechanical, Civil, Fluid, Thermodynamics, and Math with 2D SFD/BMD, Mohr\'s Circle, and IEEE/ASME reports.';

export function useSeo({
  title,
  description,
  discipline,
  calculator,
  canonicalUrl,
}: SeoProps) {
  useEffect(() => {
    // 1. Dynamic Page Title Calculation (target 50-60 chars)
    let pageTitle = DEFAULT_TITLE;
    if (calculator === 'factor-calculator' || calculator === 'factor') {
      pageTitle = 'Factor Calculator — Prime Factors & GCF | Engineering SuperHub';
    } else if (calculator) {
      const formattedCalc = calculator
        .split('-')
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
      const candidate = `${formattedCalc} Calculator | Engineering SuperHub`;
      pageTitle = candidate.length <= 62 ? candidate : `${formattedCalc} Calculator`;
    } else if (discipline) {
      const formattedDisc = discipline.charAt(0).toUpperCase() + discipline.slice(1);
      pageTitle = `${formattedDisc} Engineering Calculators | Engineering SuperHub`;
    } else if (title) {
      pageTitle = `${title} | Engineering SuperHub`;
    }
    document.title = pageTitle;

    // 2. Dynamic Meta Description (target 140-155 chars)
    let pageDesc = description;
    if (!pageDesc) {
      if (calculator === 'factor-calculator' || calculator === 'factor') {
        pageDesc = 'Free online Factor Calculator. Find positive and negative factors, prime factorization trees, factor pairs, GCF, and LCM with step-by-step solutions.';
      } else if (calculator) {
        const calcLabel = calculator.replace(/-/g, ' ');
        pageDesc = `Free ${calcLabel} calculator with step-by-step engineering formulas, governing equations, unit conversions, and IEEE/ASME verified calculation reports.`;
      } else if (discipline) {
        pageDesc = `Free ${discipline} engineering calculators, governing formulas, 2D visualizers, and IEEE, ASME, and IS standard verified calculation tools online.`;
      } else {
        pageDesc = DEFAULT_DESC;
      }
    }

    let metaDescTag = document.querySelector('meta[name="description"]');
    if (metaDescTag) {
      metaDescTag.setAttribute('content', pageDesc);
    } else {
      metaDescTag = document.createElement('meta');
      metaDescTag.setAttribute('name', 'description');
      metaDescTag.setAttribute('content', pageDesc);
      document.head.appendChild(metaDescTag);
    }

    // 3. Absolute Production Canonical Link
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    const absoluteCanonical = canonicalUrl || `${PRODUCTION_DOMAIN}${currentPath === '/' ? '' : currentPath}`;

    let canonicalTag = document.querySelector('link[rel="canonical"]');
    if (canonicalTag) {
      canonicalTag.setAttribute('href', absoluteCanonical);
    } else {
      canonicalTag = document.createElement('link');
      canonicalTag.setAttribute('rel', 'canonical');
      canonicalTag.setAttribute('href', absoluteCanonical);
      document.head.appendChild(canonicalTag);
    }

    // 4. Update Open Graph Meta Tags
    const setMetaTag = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (tag) {
        tag.setAttribute('content', content);
      } else {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        tag.setAttribute('content', content);
        document.head.appendChild(tag);
      }
    };

    setMetaTag('og:title', pageTitle);
    setMetaTag('og:description', pageDesc);
    setMetaTag('og:url', absoluteCanonical);

    // 5. Update Schema.org JSON-LD Structured Data
    let schemaScript = document.getElementById('engineering-schema-ld') as HTMLScriptElement | null;
    if (!schemaScript) {
      schemaScript = document.createElement('script');
      schemaScript.id = 'engineering-schema-ld';
      schemaScript.type = 'application/ld+json';
      document.head.appendChild(schemaScript);
    }

    const schemaData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'SoftwareApplication',
          name: pageTitle,
          applicationCategory: 'EngineeringCalculator',
          operatingSystem: 'All',
          description: pageDesc,
          url: absoluteCanonical,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          }
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: PRODUCTION_DOMAIN
            },
            ...(discipline ? [{
              '@type': 'ListItem',
              position: 2,
              name: `${discipline.charAt(0).toUpperCase() + discipline.slice(1)} Engineering`,
              item: `${PRODUCTION_DOMAIN}/calculators/${discipline}`
            }] : []),
            ...(calculator ? [{
              '@type': 'ListItem',
              position: 3,
              name: calculator.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
              item: `${PRODUCTION_DOMAIN}/calculators/${discipline || 'engineering'}/${calculator}`
            }] : [])
          ]
        }
      ]
    };

    schemaScript.textContent = JSON.stringify(schemaData);
  }, [title, description, discipline, calculator, canonicalUrl]);
}
