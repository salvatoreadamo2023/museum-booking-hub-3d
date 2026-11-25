import * as THREE from 'three'
import { rng } from './utilita'

// Tutte le texture della sala sono disegnate al volo su un canvas: niente immagini da scaricare.

export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Testo su una o più righe (la prima più grande): targhette, pannelli, numeri dei posti. */
export function textTex(lines, { w = 512, h = 128, bg = '#b08d57', fg = '#2a1f12', font = '600 40px Georgia, serif', align = 'center' } = {}) {
  const righe = Array.isArray(lines) ? lines : [lines]
  return canvasTex(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
    }
    g.fillStyle = fg
    g.textAlign = align
    g.textBaseline = 'middle'
    righe.forEach((riga, i) => {
      g.font = i === 0 ? font : font.replace(/\d+px/, (m) => Math.round(parseInt(m) * 0.62) + 'px')
      g.fillText(riga, align === 'center' ? w / 2 : 16, (h / (righe.length + 1)) * (i + 1))
    })
  })
}

/** Numero del posto proiettato a terra: bianco con un bordo scuro, si legge anche sul pavimento illuminato. */
export function numeroTex(n) {
  return canvasTex(160, 80, (g, w, h) => {
    g.font = '700 54px Inter, Arial, sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineJoin = 'round'
    g.lineWidth = 10
    g.strokeStyle = 'rgba(2, 4, 10, 0.85)'
    g.strokeText(String(n), w / 2, h / 2 + 2)
    g.fillStyle = '#ffffff'
    g.fillText(String(n), w / 2, h / 2 + 2)
  })
}

/** Ombra morbida sotto ogni persona (costa molto meno delle ombre vere). */
export function blobTex() {
  return canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, 'rgba(0,0,0,.85)')
    gr.addColorStop(0.45, 'rgba(0,0,0,.45)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(0, 0, 128, 128)
  }, false)
}

/** Pavimento in resina scura con piccole imperfezioni e giunti. */
export function floorTex() {
  const t = canvasTex(1024, 1024, (g, w, h) => {
    const R = rng(4)
    g.fillStyle = '#2b2f37'
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '0,0,0' : '200,210,230'},${R() * 0.06})`
      g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3)
    }
    g.strokeStyle = 'rgba(0,0,0,.35)'
    g.lineWidth = 2
    for (let k = 0; k <= 4; k++) {
      g.beginPath()
      g.moveTo(k * 256, 0)
      g.lineTo(k * 256, h)
      g.stroke()
      g.beginPath()
      g.moveTo(0, k * 256)
      g.lineTo(w, k * 256)
      g.stroke()
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  return t
}

/** Luce LED "dipinta" sul muro: più forte in basso e in alto, dove ci sono le strisce. */
export function wallGlowTex() {
  return canvasTex(8, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0)
    gr.addColorStop(0, 'rgba(255,255,255,1)')
    gr.addColorStop(0.12, 'rgba(255,255,255,.35)')
    gr.addColorStop(0.4, 'rgba(255,255,255,.06)')
    gr.addColorStop(0.92, 'rgba(255,255,255,.04)')
    gr.addColorStop(1, 'rgba(255,255,255,.3)')
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
  })
}

/** Alone rettangolare dietro i pannelli retroilluminati. */
export function haloTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = Math.max(0, Math.abs(x - w / 2) - w * 0.3) / (w * 0.2)
        const dy = Math.max(0, Math.abs(y - h / 2) - h * 0.3) / (h * 0.2)
        const a = Math.pow(1 - Math.min(1, Math.hypot(dx, dy)), 2.2)
        const i = (y * w + x) * 4
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
        img.data[i + 3] = a * 255
      }
    }
    g.putImageData(img, 0, 0)
  })
}

// ---------- pannelli informativi e titolo dello schermo ----------

function rettangoloArrotondato(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

function aCapo(g, testo, larghezza) {
  const righe = []
  let riga = ''
  for (const parola of testo.split(' ')) {
    const prova = riga ? `${riga} ${parola}` : parola
    if (g.measureText(prova).width > larghezza && riga) {
      righe.push(riga)
      riga = parola
    } else riga = prova
  }
  righe.push(riga)
  return righe
}

/** Icone a linea disegnate nel cerchio del pannello (centro 0,0, raggio circa 70). */
const ICONE = {
  quarzo(g) {
    g.beginPath()
    g.moveTo(0, -72); g.lineTo(26, -40); g.lineTo(26, 40); g.lineTo(0, 72); g.lineTo(-26, 40); g.lineTo(-26, -40); g.closePath()
    g.moveTo(0, -72); g.lineTo(0, 72)
    g.moveTo(-26, -40); g.lineTo(0, -30); g.lineTo(26, -40)
    g.moveTo(-26, 40); g.lineTo(0, 50); g.lineTo(26, 40)
    g.stroke()
  },
  geode(g) {
    g.beginPath()
    g.ellipse(0, 0, 70, 52, 0, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const x = Math.cos(a) * 46, y = Math.sin(a) * 32
      g.moveTo(x, y); g.lineTo(x * 0.35, y * 0.35)
    }
    g.stroke()
  },
  pirite(g) {
    g.beginPath()
    g.moveTo(0, -60); g.lineTo(56, -30); g.lineTo(56, 34); g.lineTo(0, 64); g.lineTo(-56, 34); g.lineTo(-56, -30); g.closePath()
    g.moveTo(-56, -30); g.lineTo(0, 0); g.lineTo(56, -30)
    g.moveTo(0, 0); g.lineTo(0, 64)
    g.stroke()
  },
  ammonite(g) {
    g.beginPath()
    for (let a = 0; a < Math.PI * 6; a += 0.05) {
      const r = 4 + a * 3.6
      const x = Math.cos(a) * r, y = Math.sin(a) * r
      a ? g.lineTo(x, y) : g.moveTo(x, y)
    }
    g.stroke()
  },
  cranio(g) {
    // osso fossile
    g.beginPath()
    g.moveTo(-40, -22); g.lineTo(40, -22)
    g.moveTo(-40, 22); g.lineTo(40, 22)
    g.stroke()
    ;[[-52, -18], [-52, 18], [52, -18], [52, 18]].forEach(([x, y]) => {
      g.beginPath()
      g.arc(x, y, 18, 0, Math.PI * 2)
      g.stroke()
    })
  },
  museo(g) {
    g.beginPath()
    g.moveTo(-64, -24); g.lineTo(0, -66); g.lineTo(64, -24); g.closePath()
    for (let i = -2; i <= 2; i++) { g.moveTo(i * 26, -14); g.lineTo(i * 26, 44) }
    g.moveTo(-68, 56); g.lineTo(68, 56)
    g.stroke()
  },
}

/**
 * Pannello informativo con angoli arrotondati: icona del reperto in un cerchio, etichetta, nome e invito.
 * Lo sfondo è quasi opaco e il testo grande, così si legge anche da lontano.
 */
export function pannelloTex({ etichetta, nome, invito, icona, colore }) {
  return canvasTex(1024, 600, (g, w, h) => {
    const c = new THREE.Color(colore)
    const rgb = (a) => `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},${a})`
    rettangoloArrotondato(g, 8, 8, w - 16, h - 16, 48)
    const sfondo = g.createLinearGradient(0, 0, 0, h)
    sfondo.addColorStop(0, '#111a30')
    sfondo.addColorStop(1, '#070b16')
    g.fillStyle = sfondo
    g.fill()
    g.lineWidth = 5
    g.strokeStyle = rgb(0.85)
    g.stroke()
    // cerchio con l'icona
    const ix = 200, iy = h / 2
    const alone = g.createRadialGradient(ix, iy, 20, ix, iy, 150)
    alone.addColorStop(0, rgb(0.35))
    alone.addColorStop(1, rgb(0))
    g.fillStyle = alone
    g.fillRect(ix - 160, iy - 160, 320, 320)
    g.beginPath()
    g.arc(ix, iy, 118, 0, Math.PI * 2)
    g.lineWidth = 4
    g.strokeStyle = rgb(0.9)
    g.stroke()
    g.save()
    g.translate(ix, iy)
    g.lineWidth = 7
    g.lineJoin = g.lineCap = 'round'
    g.strokeStyle = '#ffffff'
    ;(ICONE[icona] || ICONE.museo)(g)
    g.restore()
    // testi
    const tx = 370, larghezza = w - tx - 60
    g.textBaseline = 'alphabetic'
    g.fillStyle = rgb(1)
    g.font = '600 40px Inter, Arial, sans-serif'
    g.fillText(etichetta, tx, 165)
    g.fillStyle = '#ffffff'
    g.font = '600 78px Lora, Georgia, serif'
    let righe = aCapo(g, nome, larghezza)
    if (righe.length > 2) righe = [righe[0], `${righe.slice(1).join(' ')}`]
    // se la seconda riga (o una parola sola) è troppo lunga la accorcio con i puntini
    righe = righe.map((r) => {
      let t = r
      while (t.length > 1 && g.measureText(t).width > larghezza) t = t.slice(0, -2) + '…'
      return t
    })
    righe.forEach((r, i) => g.fillText(r, tx, 262 + i * 88))
    g.fillStyle = '#b9c4dc'
    g.font = '500 34px Inter, Arial, sans-serif'
    g.fillText(invito, tx, 262 + righe.length * 88 + 26)
  })
}

/** Fascia in basso a sinistra sullo schermo: nome della galleria e titolo dell'itinerario. */
export function titoloSchermoTex(titolo, sottotitolo, colore) {
  return canvasTex(2048, 788, (g, w, h) => {
    const c = new THREE.Color(colore)
    const fascia = g.createLinearGradient(0, h * 0.55, 0, h)
    fascia.addColorStop(0, 'rgba(2,4,10,0)')
    fascia.addColorStop(1, 'rgba(2,4,10,0.78)')
    g.fillStyle = fascia
    g.fillRect(0, 0, w, h)
    g.fillStyle = `rgb(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0})`
    g.fillRect(110, h - 236, 8, 150)
    g.fillStyle = 'rgba(230,236,250,0.9)'
    g.font = '500 54px Inter, Arial, sans-serif'
    g.fillText(sottotitolo, 150, h - 186)
    g.fillStyle = '#ffffff'
    let dimensione = 104 // titoli lunghi: rimpicciolisco il carattere finché sta nello schermo
    do g.font = `600 ${dimensione}px Lora, Georgia, serif`
    while (g.measureText(titolo).width > w - 300 && (dimensione -= 6) > 48)
    g.fillText(titolo, 150, h - 92)
  })
}
