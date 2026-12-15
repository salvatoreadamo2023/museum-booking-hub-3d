import { descrizionePosti, formatDataOra, formatEuro } from './formatters'
import { eUnder16, NOTA_UNDER16 } from './tariffe'

/** Ricevuta PDF di una prenotazione (stesso aspetto del prototipo). */
export async function scaricaRicevuta(prenotazione, titolare) {
  // jsPDF e la libreria del QR sono pesanti: le scarico solo quando serve davvero una ricevuta
  const [{ jsPDF }, moduloQr] = await Promise.all([import('jspdf'), import('qrcode')])
  const QRCode = moduloQr.default ?? moduloQr // libreria CommonJS: a seconda del bundler arriva come default
  const doc = new jsPDF()
  const posti = descrizionePosti(prenotazione.posti)
  const tariffe = Object.entries(
    prenotazione.posti.reduce((conteggio, p) => ({ ...conteggio, [p.tariffa]: (conteggio[p.tariffa] ?? 0) + 1 }), {}),
  )
    .map(([nome, quanti]) => `${nome} x${quanti}`)
    .join(', ')

  // Intestazione Museo
  doc.setFillColor(180, 83, 9) // Colore #b45309
  doc.rect(0, 0, 210, 25, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text('GALLERIA GEOLOGICA - RICEVUTA PRENOTAZIONE', 15, 16)

  // Info Prenotazione
  doc.setTextColor(15, 23, 42)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text(`CODICE PRENOTAZIONE: ${prenotazione.codice}`, 15, 38)

  doc.setLineWidth(0.5)
  doc.setDrawColor(226, 232, 240)
  doc.line(15, 42, 195, 42)

  // Dettagli
  doc.setFontSize(10)
  const riga = (etichetta, valore, y, colore) => {
    doc.setTextColor(15, 23, 42)
    doc.setFont('helvetica', 'normal')
    doc.text(etichetta, 15, y)
    if (colore) doc.setTextColor(...colore)
    doc.setFont('helvetica', 'bold')
    doc.text(valore, 65, y)
  }

  riga('Titolare:', titolare, 52)
  riga('Itinerario:', prenotazione.tour, 60)
  riga('Stato:', prenotazione.stato === 'CONFERMATA' ? 'CONFERMATA' : 'ANNULLATA', 68,
    prenotazione.stato === 'CONFERMATA' ? [21, 128, 61] : [185, 28, 28])
  riga('Data & Orario:', formatDataOra(prenotazione.data, prenotazione.orario), 76)
  riga('Posti:', posti, 84)
  riga('Tariffe:', tariffe, 92)
  riga('Costo Totale:', formatEuro(prenotazione.totale), 100)

  doc.setTextColor(15, 23, 42)
  doc.line(15, 108, 195, 108)

  // QR code vero, leggibile da qualsiasi app: contiene SOLO il codice della prenotazione (es. MBH-6436),
  // nessun dato personale. È disegnato come vettore (un quadratino per modulo), quindi resta nitido in stampa.
  doc.setFont('helvetica', 'bold')
  doc.text('CODICE DELLA PRENOTAZIONE (QR CODE):', 15, 120)

  const startX = 15
  const startY = 126
  const size = 40

  // sfondo bianco e cornice: il bianco attorno al codice (zona di rispetto) serve ai lettori per trovarlo
  doc.setFillColor(255, 255, 255)
  doc.rect(startX, startY, size, size, 'F')
  doc.setDrawColor(15, 23, 42)
  doc.rect(startX, startY, size, size, 'S')

  const qr = QRCode.create(prenotazione.codice, { errorCorrectionLevel: 'M' })
  const moduli = qr.modules.size
  const margine = 4 // moduli bianchi su ogni lato, come chiede lo standard QR
  const lato = size / (moduli + margine * 2)
  doc.setFillColor(15, 23, 42)
  // ogni tratto orizzontale di moduli neri diventa un solo rettangolo: niente righine bianche tra moduli vicini
  for (let r = 0; r < moduli; r++) {
    for (let c = 0; c < moduli; c++) {
      if (!qr.modules.get(r, c)) continue
      const inizio = c
      while (c + 1 < moduli && qr.modules.get(r, c + 1)) c++
      doc.rect(startX + (margine + inizio) * lato, startY + (margine + r) * lato, (c - inizio + 1) * lato, lato, 'F')
    }
  }

  // Tariffa Under 16: nessuna verifica online, l'eventuale controllo è all'ingresso (accanto al QR, il resto non si sposta)
  if (prenotazione.posti.some((p) => eUnder16(p.tariffa))) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(71, 85, 105)
    doc.text(doc.splitTextToSize(NOTA_UNDER16, 125), 65, 132)
  }

  // Note di pie' pagina
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8)
  doc.setTextColor(100, 116, 139)
  doc.text("Mostra questa ricevuta al personale all'ingresso del museo.", 15, 174)
  doc.text('Galleria Geologica — Museum Booking Hub 3D', 15, 179)

  doc.save(`Dettaglio_Prenotazione_${prenotazione.codice}.pdf`)
}
