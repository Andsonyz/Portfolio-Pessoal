import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const config = JSON.parse(await readFile('seo.config.json', 'utf8'))
const official = config.mode === 'official'
const routes = config.entityType === 'Person' ? ['/'] : ['/', '/aposentadorias', '/bpc']
const sitemap = await readFile('dist/sitemap.xml', 'utf8')
for (const route of [...routes, '/404']) {
  const html = await readFile(`dist/${route === '/' ? 'index' : route.slice(1)}.html`, 'utf8')
  assert(html.includes('<h1'), `Missing readable content at ${route}`)
  for (const property of [
    'description',
    'robots',
    'og:title',
    'og:description',
    'og:image',
    'twitter:image',
  ]) {
    assert.equal(
      [...html.matchAll(new RegExp(`(?:name|property)="${property}"`, 'g'))].length,
      1,
      `Duplicate or missing ${property} at ${route}`,
    )
  }
  const indexable = official && route !== '/404'
  assert(html.includes(indexable ? 'index, follow, max-image-preview:large' : 'noindex, follow'))
  if (indexable) {
    const url = `${config.origin}${route}`
    assert(html.includes(`rel="canonical" href="${url}"`))
    assert(sitemap.includes(`<loc>${url}</loc>`))
    assert(html.includes('itemscope'))
  }
  if (route === '/404') assert(!html.includes('rel="canonical"'))
}
assert.equal([...sitemap.matchAll(/<loc>/g)].length, official ? routes.length : 0)
const robots = await readFile('dist/robots.txt', 'utf8')
assert(robots.includes('Allow: /')) // A demo must remain crawlable to expose noindex.
assert.equal(robots.includes('Sitemap:'), official)
console.log(
  'SEO checks passed: per-route metadata, content, canonical URLs, sitemap and indexing policy',
)
