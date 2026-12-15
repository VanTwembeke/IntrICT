import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import CookieConsent from "@/components/common/CookieConsent";
import FacebookPixel from "@/components/common/FacebookPixel";
import ConditionalAnalytics from "@/components/common/ConditionalAnalytics";
import Providers from "@/components/Providers";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap", 
});

const SITE_URL = "https://www.intrict.com";
const SITE_NAME = "IntrICT";
const SITE_DESCRIPTION =
  "IntrICT is een onafhankelijk Belgisch technologiebedrijf opgericht door Jonas Van Twembeke. " +
  "IntrICT bouwt moderne websites, Next.js webapplicaties, automatisering, AI-integraties " +
  "en digitale strategie voor KMO's in België en Nederland.";
const OG_IMAGE = `${SITE_URL}/og-image.jpg`; // place a 1200×630 image here

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  title: {
    default: `${SITE_NAME} — Moderne websites die werken`,
    template: `%s | ${SITE_NAME}`,
  },

  description: SITE_DESCRIPTION,

  keywords: [
    "web developer Gent",
    "website laten maken België",
    "Next.js developer",
    "React developer Gent",
    "webdesign Oost-Vlaanderen",
    "SEO optimalisatie",
    "webshop maken",
    "UI UX design",
    "freelance web developer",
    "website onderhoud",
    "TypeScript developer",
    "Tailwind CSS",
    "digitale strategie",
    "IntrICT",
  ],

  authors: [{ name: "IntrICT", url: SITE_URL }],
  creator: "IntrICT",
  publisher: "IntrICT",

  alternates: {
    canonical: "/",
    languages: {
      "nl-BE": "/",
      "x-default": "/",
    },
  },

  // ── Open Graph (LinkedIn, Facebook, WhatsApp previews) ───────────────────
  openGraph: {
    type: "website",
    locale: "nl_BE",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Moderne websites die werken`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "IntrICT — Web development studio in Gent",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Moderne websites die werken`,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
    // creator: "@xhandle", 
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // ── Verification placeholders ────────────────────────────────────────────
  // verification: {
  //   google: "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  //   other: { "msvalidate.01": "XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX" },
  // },

  category: "technology",
  applicationName: SITE_NAME,
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": ["Organization", "LocalBusiness", "ProfessionalService"],
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  legalName: "IntrICT",
  alternateName: "IntrICT Web Development",
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/brand/badge_light_v2.png`,
    width: 520,
    height: 180,
  },
  image: `${SITE_URL}/brand/badge_light_v2.png`,
  description: SITE_DESCRIPTION,
  disambiguatingDescription:
    "IntrICT is een onafhankelijk Belgisch technologiebedrijf van Jonas Van Twembeke en is niet gelieerd aan Intric.ai.",
  slogan: "Moderne websites die werken",
  founder: { "@id": `${SITE_URL}/#founder` },
  foundingDate: "2026",
  foundingLocation: {
    "@type": "Place",
    name: "Gent, België",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Gent",
      addressRegion: "Oost-Vlaanderen",
      addressCountry: "BE",
    },
  },
  knowsAbout: [
    "Web development",
    "Next.js",
    "React",
    "TypeScript",
    "Web applications",
    "Workflow automation",
    "AI integrations",
    "SaaS development",
    "Generative Engine Optimization",
    "Search Engine Optimization",
    "Digital strategy",
    "UI/UX design",
    "GDPR compliance",
  ],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Nevele",
    addressLocality: "Gent",
    addressRegion: "Oost-Vlaanderen",
    postalCode: "9850",
    addressCountry: "BE",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 51.0543,
    longitude: 3.7174,
  },
  areaServed: [
    { "@type": "Country", name: "België" },
    { "@type": "Country", name: "Nederland" },
  ],
  serviceType: [
    "Website Ontwikkeling",
    "Next.js Development",
    "UI/UX Design",
    "SEO Optimalisatie",
    "GEO (Generative Engine Optimization)",
    "E-commerce Ontwikkeling",
    "Technische Ondersteuning",
    "Logo & Branding",
    "Digitale Strategie",
    "GDPR Compliance",
    "API Development",
    "AI Training & Workshops",
    "AI Development",
    "AI Integraties",
    "Workflow Automatisering",
    "SaaS Productontwikkeling",
  ],
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer service",
      availableLanguage: ["Dutch", "English"],
      email: "info@intrict.com",
      telephone: "+32470631475",
      contactOption: "TollFree",
    },
    {
      "@type": "ContactPoint",
      contactType: "technical support",
      availableLanguage: ["Dutch", "English"],
      email: "info@intrict.com",
      contactOption: "TollFree",
    },
  ],
  sameAs: [
    "https://www.linkedin.com/in/VanTwembeke",
    "https://github.com/VanTwembeke",
    "https://www.instagram.com/intrict.9000",
    "https://www.facebook.com/profile.php?id=61572120638573",
  ],
  priceRange: "€€",
  speakable: {
    "@type": "SpeakableSpecification",
    cssSelector: ["h1", "h2", ".excerpt", "article p:first-of-type"],
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
    opens: "09:00",
    closes: "18:00",
  },
  hasOfferCatalog: { "@id": `${SITE_URL}/#services` },
  brand: {
    "@type": "Brand",
    name: "IntrICT",
  },
};

const personJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': `${SITE_URL}/#founder`,
  name: 'Jonas Van Twembeke',
  url: `${SITE_URL}/over`,
  image: `${SITE_URL}/images/Profiel.png`,
  jobTitle: 'Web Developer & Digital Strategist',
  worksFor: { '@id': `${SITE_URL}/#organization` },
  affiliation: { '@id': `${SITE_URL}/#organization` },
  sameAs: [
    'https://www.linkedin.com/in/VanTwembeke',
    'https://github.com/VanTwembeke',
  ],
  knowsAbout: [
    'Next.js',
    'React',
    'TypeScript',
    'UI/UX Design',
    'SEO Optimization',
    'Digital Strategy',
    'Web Development',
    'AI Integrations',
    'Automation',
    'SaaS Development',
    'Generative Engine Optimization',
  ],
  knowsLanguage: ['Dutch', 'English'],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Gent',
    addressRegion: 'Oost-Vlaanderen',
    addressCountry: 'BE',
  },
};

const offerCatalogJsonLd = {
  "@context": "https://schema.org",
  "@type": "OfferCatalog",
  "@id": `${SITE_URL}/#services`,
  name: "IntrICT Dienstenaanbod",
  provider: { "@id": `${SITE_URL}/#organization` },
  itemListElement: ['Websites en webshops', 'AI en digitaal advies', 'Websiteonderhoud'].map((name) => ({
    "@type": "Offer",
    itemOffered: { "@type": "Service", name, provider: { "@id": `${SITE_URL}/#organization` } },
    url: `${SITE_URL}/#pricing`,
  })),
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  publisher: { "@id": `${SITE_URL}/#organization` },
  inLanguage: "nl-BE",
  about: { "@id": `${SITE_URL}/#organization` },
  mentions: [
    { "@id": `${SITE_URL}/#founder` },
    { "@id": `${SITE_URL}/#services` },
  ],
  potentialAction: {
    "@type": "SearchAction",
    target: `${SITE_URL}/?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl-BE">
      <body className={`${geistMono.variable} font-mono antialiased`}>
        {/* Google Consent Mode v2 — defaults VOOR GTM instellen */}
        <Script id="gtm-consent-defaults" strategy="beforeInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',functionality_storage:'denied',personalization_storage:'denied',security_storage:'granted',wait_for_update:500});`}
        </Script>
        {/* Google Tag Manager — afterInteractive: niet-blokkerend, na consent defaults */}
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-K26RHWGJ');`,
          }}
        />
        {/* GTM noscript fallback */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-K26RHWGJ"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <Providers>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(offerCatalogJsonLd).replace(/</g, "\\u003c"),
          }}
        />

        {children}
        <CookieConsent />
        <FacebookPixel />
        <ConditionalAnalytics />
        </Providers>
      </body>
    </html>
  );
}
