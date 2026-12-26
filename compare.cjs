const fs = require('fs'), zlib = require('zlib'), path = require('path')
const names = ['cl', 'clang', 'published'], files = process.argv.slice(2).map((f) => path.resolve(f))
const m = {}
names.forEach((n, i) => {
  const b = fs.readFileSync(files[i])
  console.log(n.padEnd(10), b.length, 'gz', zlib.gzipSync(b, { level: 9 }).length)
  m[n] = require(files[i])
})
const png = fs.readFileSync('un-optimized.png'), jpg = fs.readFileSync('un-optimized.jpg'), svg = fs.readFileSync('input-debian.svg')
const ops = {
  svg: (x) => x.Transformer.fromSvg(svg, '#fff').rawPixelsSync(),
  webp: (x) => new x.Transformer(png).webpSync(75),
  jpegDecode: (x) => new x.Transformer(jpg).rawPixelsSync(),
  jpegEncode: (x) => new x.Transformer(jpg).jpegSync(80),
  avif: (x) => new x.Transformer(jpg).resize(600).avifSync({ speed: 8 }),
  png: (x) => x.losslessCompressPngSync(png),
}
for (const [op, f] of Object.entries(ops)) {
  const t = {}, out = {}
  names.forEach((n) => (t[n] = []))
  const stop = Date.now() + 9000
  for (let i = 0; i < 4 || (Date.now() < stop && i < 80); i++)
    for (let j = 0; j < 3; j++) {
      const n = names[(i + j) % 3], s = process.hrtime.bigint()
      out[n] = f(m[n])
      if (i) t[n].push(Number(process.hrtime.bigint() - s) / 1e6)
    }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1].toFixed(1)
  console.log(op.padEnd(11), names.map((n) => `${n} ${med(t[n])}ms`).join('  '), 'n=' + t.cl.length, out.cl.equals(out.clang) ? 'identical' : `DIFFERENT (${out.cl.length} vs ${out.clang.length} bytes)`)
}
