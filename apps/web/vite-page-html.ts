import type { Plugin } from 'vite'
import { BRANCHES, type Branch } from './src/constants/branches.ts'
import { PAGE_META, SITE_URL, pageUrl, type PublicRoute } from './src/constants/page-meta.ts'
import { IN_SHOP_SERVICES } from './src/constants/services.ts'
import { SOCIAL_LINKS } from './src/constants/social.ts'

const START = '<!-- page-head -->'
const END = '<!-- /page-head -->'
const SHARE_IMAGE = `${SITE_URL}/share.jpg`
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/** "Mon – Sun: 08:00 – 20:00" as schema.org opening hours. An unreadable line stops the build. */
function openingHours(line: string) {
  const match = line.match(/^(\w{3})\s*[–-]\s*(\w{3}):\s*(\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)$/)
  const day = (short: string) => DAYS.findIndex((name) => name.startsWith(short))
  if (!match || day(match[1]) < 0 || day(match[2]) < day(match[1])) throw new Error(`Unreadable opening hours: ${line}`)
  return {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: DAYS.slice(day(match[1]), day(match[2]) + 1),
    opens: match[3],
    closes: match[4],
  }
}

/** Only services with one exact price; ranges and "From" prices are left out. */
const offers = IN_SHOP_SERVICES.flatMap((service) => {
  const price = service.price.match(/^MK(\d+)$/)
  if (!price) return []
  return [{ '@type': 'Offer', price: Number(price[1]), priceCurrency: 'MWK', itemOffered: { '@type': 'Service', name: service.name } }]
})

function salon(branch: Branch) {
  return {
    '@type': 'HairSalon',
    '@id': `${SITE_URL}/locations#${branch.id}`,
    name: `FreshFades ${branch.name}`,
    parentOrganization: { '@id': `${SITE_URL}/#organization` },
    url: `${SITE_URL}/locations`,
    image: SHARE_IMAGE,
    telephone: branch.phone.replace(/\s/g, ''),
    address: {
      '@type': 'PostalAddress',
      streetAddress: branch.address.join(', '),
      addressLocality: branch.name.split(' – ')[0],
      addressCountry: 'MW',
    },
    openingHoursSpecification: branch.hours.map(openingHours),
    currenciesAccepted: 'MWK',
    hasOfferCatalog: { '@type': 'OfferCatalog', name: 'In-shop services', itemListElement: offers },
  }
}

function structuredData(): string {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: 'FreshFades Shaves & Cuts',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/pwa/icon-512.png`,
        sameAs: SOCIAL_LINKS.map((link) => link.href),
      },
      ...BRANCHES.map(salon),
    ],
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

/** Everything in <head> that differs from page to page. */
function pageHead(route: PublicRoute): string {
  const title = escapeHtml(PAGE_META[route].title)
  const description = escapeHtml(PAGE_META[route].description)
  const url = escapeHtml(pageUrl(route))
  const property = (name: string, content: string) => `<meta property="${name}" content="${content}">`
  return [
    START,
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<link rel="canonical" href="${url}">`,
    property('og:type', 'website'),
    property('og:site_name', 'FreshFades'),
    property('og:title', title),
    property('og:description', description),
    property('og:url', url),
    property('og:image', SHARE_IMAGE),
    property('og:image:width', '1200'),
    property('og:image:height', '630'),
    property('og:image:alt', escapeHtml("FreshFades barber cutting a client's hair")),
    property('og:locale', 'en_GB'),
    '<meta name="twitter:card" content="summary_large_image">',
    ...(route === 'home' || route === 'locations' ? [structuredData()] : []),
    END,
  ].join('\n    ')
}

/** Gives index.html the home page's head, and writes one <route>.html with its own head per other public page. */
export default function pageHtml(): Plugin {
  return {
    name: 'freshfades-page-html',
    transformIndexHtml(html) {
      return html.replace(/<title>[\s\S]*?<\/title>/, () => pageHead('home'))
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html']
        if (!index || index.type !== 'asset') return
        const html = String(index.source)
        const start = html.indexOf(START)
        const end = html.indexOf(END)
        if (start < 0 || end < 0) this.error('index.html has no page head to replace')
        for (const route of Object.keys(PAGE_META) as PublicRoute[]) {
          if (route === 'home') continue
          this.emitFile({
            type: 'asset',
            fileName: `${route}.html`,
            source: html.slice(0, start) + pageHead(route) + html.slice(end + END.length),
          })
        }
      },
    },
  }
}
