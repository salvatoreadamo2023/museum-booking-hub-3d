import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { rng } from './utilita'

// Visitatori: 8 personaggi della Microsoft Rocketbox Avatar Library (licenza MIT), 4 donne e 4 uomini con vestiti veri,
// animati con pose di attesa della stessa libreria. Modelli e animazioni usano lo stesso scheletro "Bip01",
// quindi le pose si applicano direttamente. Provenienza e licenza in ASSET-LICENSES.md.
// I file .glb stanno in public/models e si scaricano solo la prima volta che si apre la sala.
const BASE = `${import.meta.env.BASE_URL}models/`
const MODELLI = [1, 2, 3, 4].flatMap((n) => [
  { file: `donna-${n}.glb`, tipo: 'donna' },
  { file: `uomo-${n}.glb`, tipo: 'uomo' },
])
const ANIMAZIONI = { donna: 'attesa-donna.glb', uomo: 'attesa-uomo.glb' }
const STATURA = { donna: 1.66, uomo: 1.77 }

let caricamento = null // promessa condivisa: tornando sulla pagina i modelli non si riscaricano

/** Texture e materiali dei modelli originali: sono condivisi da tutti i cloni, quindi non vanno mai liberati. */
export const TEXTURE_CONDIVISE = new Set()
export const MATERIALI_CONDIVISI = new Set()

function segnaCondivisi(scena) {
  scena.traverse((o) => {
    if (!o.isMesh) return
    o.userData.condiviso = true
    MATERIALI_CONDIVISI.add(o.material)
    for (const k in o.material) {
      const v = o.material[k]
      if (v && v.isTexture) TEXTURE_CONDIVISE.add(v)
    }
  })
}

// Altezza del modello dai piedi alla cima della testa, per scalarlo a una statura realistica
function altezza(scena) {
  scena.updateMatrixWorld(true)
  const v = new THREE.Vector3()
  let cima = -Infinity
  let fondo = Infinity
  scena.traverse((m) => {
    if (!m.isSkinnedMesh) return
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld)
      cima = Math.max(cima, v.y)
      fondo = Math.min(fondo, v.y)
    }
  })
  return cima - fondo
}

async function scarica() {
  const loader = new GLTFLoader()
  // Tutti i file partono insieme invece che uno dopo l'altro: l'attesa è quella del file più grande, non la somma
  const animazioni = Object.fromEntries(
    await Promise.all(Object.entries(ANIMAZIONI).map(async ([tipo, file]) => [tipo, (await loader.loadAsync(BASE + file)).animations])),
  )
  const modelli = await Promise.all(
    MODELLI.map(async ({ file, tipo }) => {
      try {
        const g = await loader.loadAsync(BASE + file)
        segnaCondivisi(g.scene)
        return { scena: g.scene, scala: STATURA[tipo] / altezza(g.scene), clip: animazioni[tipo], tipo }
      } catch (e) {
        console.warn('Avatar non caricato', file, e) // la sala funziona anche con qualche personaggio in meno
        return null
      }
    }),
  )
  const validi = modelli.filter(Boolean)
  if (!validi.length) throw new Error('Nessun avatar caricato')
  return validi
}

export function caricaModelli() {
  caricamento ??= scarica().catch((e) => {
    caricamento = null // al prossimo tentativo si riprova
    throw e
  })
  return caricamento
}

/** Crea il visitatore del posto n: personaggio, altezza e posa dipendono solo dal numero, quindi sono sempre gli stessi. */
export function creaPersona(modelli, n) {
  const R = rng(n * 131 + 7)
  const base = modelli[(n * 5) % modelli.length] // passo 5: posti vicini hanno sempre personaggi diversi
  const o = cloneSkinned(base.scena)
  o.scale.setScalar(base.scala * (0.95 + R() * 0.08))
  const parti = []
  o.traverse((m) => {
    if (!m.isMesh) return
    m.frustumCulled = false
    const vero = m.material.clone()
    vero.envMapIntensity = 0.8
    vero.metalness = 0
    // capelli e ciglia sono piani con trasparenza: nel "fantasma" si nascondono, altrimenti si vedrebbero come rettangoli
    if (vero.alphaTest > 0) vero.alphaTest = 0.35
    parti.push({ m, vero, soloVero: vero.alphaTest > 0 })
  })
  const clip = base.clip[Math.floor(R() * base.clip.length)]
  const mixer = new THREE.AnimationMixer(o)
  const azione = mixer.clipAction(clip)
  azione.time = R() * clip.duration // non si muovono tutti allo stesso tempo
  azione.timeScale = 0.85 + R() * 0.3
  azione.play()
  return { o, parti, mixer, dissolvenza: 1, modo: null }
}

/** 'fantasma' = posto libero (figura trasparente), 'vera' = posto scelto o occupato. */
export function vestiPersona(p, modo, materialeFantasma) {
  p.parti.forEach(({ m, vero, soloVero }) => {
    m.material = modo === 'fantasma' ? materialeFantasma : vero
    m.visible = modo !== 'fantasma' || !soloVero
  })
  p.modo = modo
}
