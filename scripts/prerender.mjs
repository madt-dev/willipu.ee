import fs from 'node:fs/promises'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { content } from '../src/content.js'
import { seasonalContent, isWinter } from '../src/season.js'
import { SUPPORTED, localePath } from '../src/locales.js'
const base = 'https://willipu.ee'
const template = await fs.readFile('dist/index.html','utf8')
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const locales = {et:'et_EE',en:'en_GB',de:'de_DE',fi:'fi_FI',lv:'lv_LV',lt:'lt_LT',ru:'ru_RU'}
const alternates = SUPPORTED.map(l=>`<link rel="alternate" hreflang="${l}" href="${base}${localePath(l)}" />`).join('\n    ') + `\n    <link rel="alternate" hreflang="x-default" href="${base}/" />`
const server = await createServer({server:{middlewareMode:true},appType:'custom'})
try {
  const {default: App} = await server.ssrLoadModule('/src/App.jsx')
  for(const lang of SUPPORTED) {
    const t = seasonalContent(content,lang)
    let html = template.replace(/<html lang="[^"]*">/,`<html lang="${lang}">`)
      .replace(/<title>[^<]*<\/title>/,`<title>${esc(t.seo.title)}</title>`)
      .replace(/<link rel="canonical" href="[^"]*"\s*\/>/,`<link rel="canonical" href="${base}${localePath(lang)}" />\n    ${alternates}`)
    for (const [name,val] of Object.entries({'description':t.seo.description,'og:title':t.seo.title,'og:description':t.seo.ogDescription,'og:locale':locales[lang],'og:url':base+localePath(lang),'twitter:title':t.seo.title,'twitter:description':t.seo.ogDescription})) {
      const re = new RegExp(`<meta (?:name|property)="${name}" content="[^"]*"\\s*/>`)
      html = html.replace(re,`<meta ${name.startsWith('og:')?'property':'name'}="${name}" content="${esc(val)}" />`)
    }
    html=html.replace(/\s*<meta property="og:locale:alternate" content="[^"]*"\s*\/>/g,'')
      .replace(/<meta property="og:locale" content="[^"]*"\s*\/>/,m=>m+SUPPORTED.filter(l=>l!==lang).map(l=>`\n    <meta property="og:locale:alternate" content="${locales[l]}" />`).join(''))
    const rendered = renderToString(React.createElement(App,{initialLang:lang}))
    html=html.replace('<div id="root"></div>',`<div id="root">${rendered}</div>`)
    const dir=`dist${localePath(lang)}`;await fs.mkdir(dir,{recursive:true});await fs.writeFile(`${dir}index.html`,html)
  }
  const lastmod = isWinter() ? '2027-01-01' : '2027-04-01'
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${SUPPORTED.map(l=>`  <url><loc>${base}${localePath(l)}</loc><lastmod>${lastmod}</lastmod>${SUPPORTED.map(a=>`<xhtml:link rel="alternate" hreflang="${a}" href="${base}${localePath(a)}" />`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${base}/" /></url>`).join('\n')}\n  <url><loc>${base}/projekt/</loc><lastmod>2026-11-17</lastmod></url>\n</urlset>\n`
  await fs.writeFile('dist/sitemap.xml',sitemap)
  console.log('Prerendered all seven localized pages.')
} finally { await server.close() }
