import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { createHash } from 'node:crypto'
import { content } from '../src/content.js'
const photos = [...new Set(Object.values(content).flatMap(t => t.pricing.groups.flatMap(g => g.photos?.map(p => p.url) || [])))].filter(p => /^\/(?!\/)/.test(p))
const manifest = {}
await fs.rm('public/optimized', {recursive:true,force:true})
await fs.mkdir('public/optimized', {recursive:true})
for (const url of photos) {
  const file = path.join('public', decodeURIComponent(url))
  const data = await fs.readFile(file)
  const hash = createHash('sha256').update(data).digest('hex').slice(0,12)
  const variants = { widths: {} }
  for (const width of [400, 800, 1600]) {
    const name = `v1-${hash}-${width}.webp`
    const info = await sharp(data).rotate().resize({width,...(width===1600?{height:width,fit:'inside'}:{}),withoutEnlargement:true}).webp({quality:width===1600?84:80}).toFile(`public/optimized/${name}`)
    variants.widths[width] = info.width
    variants[width] = `/optimized/${name}`
  }
  manifest[url] = variants
}
await fs.writeFile('src/generated-photos.js', `export const photoVariants = ${JSON.stringify(manifest,null,2)}\n`)
console.log(`Generated ${photos.length} responsive photo sets; original files retained.`)
