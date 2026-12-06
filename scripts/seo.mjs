import { readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const config = JSON.parse(await readFile('seo.config.json', 'utf8'))
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  )
const origin = config.origin
assert(['official', 'demo'].includes(config.mode), 'Choose official or demo explicitly')
if (config.mode === 'official')
  assert(
    origin && new URL(origin).protocol === 'https:' && new URL(origin).origin === origin,
    'Official sites require an HTTPS origin without a trailing slash',
  )
if (origin)
  assert(
    new URL(origin).protocol === 'https:' && new URL(origin).origin === origin,
    'Origin must be HTTPS without a trailing slash',
  )
const absolute = (path) => (origin ? new URL(path, origin).href : path)
const indexed = config.mode === 'official'
for (const key of ['name', 'entityType', 'icon', 'imageAlt', 'background'])
  assert(typeof config[key] === 'string' && config[key].trim(), `Missing SEO config: ${key}`)
assert(
  ['Person', 'LegalService', 'Organization'].includes(config.entityType),
  'Choose a supported Schema.org entity',
)

if (process.argv.includes('--assets')) {
  if (config.iconMaster) {
    const master = await readFile(config.iconMaster)
    await writeFile(
      config.icon,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="24" fill="${escape(config.background)}"/><image x="24" y="24" width="208" height="208" href="data:image/png;base64,${master.toString('base64')}"/></svg>\n`,
    )
  }

  for (const size of [48, 192, 180]) {
    await sharp(config.icon)
      .resize(size, size)
      .png()
      .toFile(`public/${size === 180 ? 'apple-touch-icon' : `favicon-${size}`}.png`)
  }
  const png = await sharp(config.icon).resize(48, 48).png().toBuffer()
  const ico = Buffer.alloc(22)
  ico.writeUInt16LE(1, 2)
  ico.writeUInt16LE(1, 4)
  ico[6] = 48
  ico[7] = 48
  ico.writeUInt16LE(1, 10)
  ico.writeUInt16LE(32, 12)
  ico.writeUInt32LE(png.length, 14)
  ico.writeUInt32LE(22, 18)
  await writeFile('public/favicon.ico', Buffer.concat([ico, png]))
  // Keep the original portrait intact; use a dedicated large search image.
  if (config.portrait) {
    const meta = await sharp(config.portrait).metadata()
    assert(meta.width >= 800, 'Use a higher resolution original portrait')
    await sharp(config.portrait)
      .resize({ width: Math.min(meta.width, 1600), withoutEnlargement: true })
      .flatten({ background: config.background })
      .jpeg({ quality: 92, mozjpeg: true })
      .toFile('public/search-portrait.jpg')
  }
  if (config.card) {
    const portrait = await sharp(config.portrait)
      .resize(420, 630, { fit: 'cover', position: 'attention' })
      .png()
      .toBuffer()
    const text = Buffer.from(
      `<svg width="1200" height="630"><rect width="1200" height="630" fill="${escape(config.background)}"/><text x="70" y="235" fill="#fff7eb" font-family="serif" font-size="68">${escape(config.name)}</text><text x="74" y="305" fill="#fff7eb" font-family="sans-serif" font-size="28">${escape(config.cardSubtitle)}</text><text x="74" y="365" fill="#fff7eb" font-family="sans-serif" font-size="24">${escape(config.cardLocation)}</text>${config.mode === 'demo' ? '<text x="74" y="520" fill="#fff7eb" font-family="sans-serif" font-size="24">DEMONSTRAÇÃO DE SITE</text>' : ''}</svg>`,
    )
    await sharp(text)
      .composite([{ input: portrait, left: 780, top: 0 }])
      .png()
      .toFile('public/og-image.png')
  }
  console.log('SEO assets generated from existing brand originals')
  process.exit(0)
}

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
})
try {
  const { pages } = await server.ssrLoadModule('/src/entry-seo.tsx')
  const template = await readFile('dist/index.html', 'utf8')
  const urls = []
  for (const page of pages()) {
    const allow = indexed && page.path !== '/404'
    const robots = allow ? 'index, follow, max-image-preview:large' : 'noindex, follow'
    const url = absolute(page.path === '/' ? '/' : page.path)
    let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(page.title)}</title>`)
    // Replace metadata rather than leaving conflicting duplicate tags.
    html = html
      .replace(
        /<meta\b[^>]*(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi,
        '',
      )
      .replace(/<link\b[^>]*rel=["'](?:canonical|icon|apple-touch-icon)["'][^>]*>/gi, '')
    if (page.client === false)
      html = html.replace(/<script\b[^>]*type="module"[^>]*><\/script>/g, '')
    const tags = [
      `<meta name="description" content="${escape(page.description)}">`,
      `<meta name="robots" content="${robots}">`,
      `<link rel="icon" href="/favicon.ico" sizes="48x48">`,
      `<link rel="icon" type="image/png" href="/favicon-192.png" sizes="192x192">`,
      `<link rel="icon" type="image/svg+xml" href="${escape(config.icon.replace(/^public/, ''))}">`,
      `<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:locale" content="pt_BR">`,
      `<meta property="og:site_name" content="${escape(config.name)}">`,
      `<meta property="og:title" content="${escape(page.title)}">`,
      `<meta property="og:description" content="${escape(page.description)}">`,
      `<meta property="og:image" content="${escape(absolute('/og-image.png'))}">`,
      `<meta property="og:image:type" content="image/png">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="${escape(config.imageAlt)}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${escape(page.title)}">`,
      `<meta name="twitter:description" content="${escape(page.description)}">`,
      `<meta name="twitter:image" content="${escape(absolute('/og-image.png'))}">`,
      `<meta name="twitter:image:alt" content="${escape(config.imageAlt)}">`,
    ]
    if (origin && page.path !== '/404')
      tags.push(
        `<link rel="canonical" href="${escape(url)}">`,
        `<meta property="og:url" content="${escape(url)}">`,
      )
    html = html.replace('</head>', `${tags.join('\n')}\n</head>`)
    // Schema.org microdata avoids adding executable inline scripts to the CSP.
    const data = allow
      ? `<div itemscope itemtype="https://schema.org/WebSite"><meta itemprop="name" content="${escape(config.name)}"><link itemprop="url" href="${escape(absolute('/'))}"><div itemprop="about" itemscope itemtype="https://schema.org/${config.entityType}"><meta itemprop="name" content="${escape(config.name)}"><link itemprop="url" href="${escape(absolute('/'))}"><link itemprop="image" href="${escape(absolute('/search-portrait.jpg'))}"></div></div>`
      : ''
    html = html.replace(
      '<div id="root"></div>',
      () => `${data}<div id="root">${page.render()}</div>`,
    )
    assert(!/__SITE_|__NAME__/.test(html), 'Unresolved metadata placeholder')
    assert(html.includes('<h1'), `Missing page content: ${page.path}`)
    await writeFile(`dist/${page.path === '/' ? 'index' : page.path.slice(1)}.html`, html)
    if (allow) urls.push(url)
  }
  await writeFile(
    'dist/robots.txt',
    `User-agent: *\nAllow: /\n${indexed ? `Sitemap: ${origin}/sitemap.xml\n` : '# Demonstration: noindex is delivered in HTML and HTTP headers.\n'}`,
  )
  await writeFile(
    'dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${escape(url)}</loc></url>`).join('')}</urlset>\n`,
  )
  if (!indexed) {
    const headers = await readFile('dist/_headers', 'utf8').catch(() => '')
    await writeFile('dist/_headers', `${headers}\n/*\n  X-Robots-Tag: noindex, follow\n`)
  }
  await mkdir('dist', { recursive: true })
  for (const file of [
    'favicon.ico',
    'favicon-48.png',
    'favicon-192.png',
    'apple-touch-icon.png',
    'search-portrait.jpg',
    'og-image.png',
  ])
    assert((await stat(`dist/${file}`)).size > 0, `Missing asset ${file}`)
  const image = await sharp('dist/og-image.png').metadata()
  assert(image.width === 1200 && image.height === 630, 'Invalid social card size')
  console.log(
    `SEO verified: ${urls.length} indexable pages; static content, metadata and images generated`,
  )
} finally {
  await server.close()
}
