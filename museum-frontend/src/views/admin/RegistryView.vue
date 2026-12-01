<script setup>
import { onMounted, ref } from 'vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import ReservationEditModal from '@/components/ReservationEditModal.vue'
import { reservationService } from '@/services/reservationService'
import { tourService } from '@/services/tourService'
import { messaggioErrore } from '@/services/api'
import { usePaginazione } from '@/composables/usePaginazione'
import { formatData, formatEuro } from '@/utils/formatters'
import { dataExcel, euro, nomeFile, rigaIntestazione, scaricaExcel } from '@/utils/excel'
import { scaricaRicevuta } from '@/utils/pdfReceipt'

const { elementi: prenotazioni, pagina, dimensione, totaleElementi, totalePagine, caricamento, errore, carica, vaiAPagina, cambiaDimensione } =
  usePaginazione(reservationService.registro, { dimensione: 20, erroreBase: 'Impossibile caricare il registro' })

const tours = ref([])
const erroreTour = ref('')
const inModifica = ref(null)

onMounted(async () => {
  carica()
  try {
    tours.value = await tourService.elenca() // servono fasce e capienza per la modifica
  } catch (e) {
    erroreTour.value = messaggioErrore(e, 'Impossibile caricare gli itinerari')
  }
})

const tourDi = (p) => tours.value.find((t) => t.id === p.tourId) ?? null

function stato(p) {
  if (p.stato !== 'CONFERMATA') return { testo: 'Annullata', classe: 'badge-ko' }
  if (p.passata) return { testo: 'Svolta', classe: 'badge-visitor' }
  return { testo: 'Confermata', classe: 'badge-ok' }
}

const esportando = ref(false)
const erroreExport = ref('')

// Excel con TUTTE le prenotazioni, non solo la pagina visibile: le scarico a blocchi da 100 (il massimo del backend)
async function esporta() {
  if (esportando.value) return
  esportando.value = true
  erroreExport.value = ''
  try {
    const tutte = []
    let p = 0
    let pagine = 1
    do {
      const risposta = await reservationService.registro(p, 100)
      tutte.push(...risposta.contenuto)
      pagine = risposta.totalePagine
      p++
    } while (p < pagine && p < 1000) // tetto di sicurezza: 100.000 righe
    // se arriva una prenotazione nuova durante l'export le pagine scorrono: tolgo gli eventuali doppioni
    const uniche = [...new Map(tutte.map((r) => [r.id, r])).values()]
    const tariffe = (r) =>
      Object.entries(r.posti.reduce((c, s) => ({ ...c, [s.tariffa]: (c[s.tariffa] ?? 0) + 1 }), {}))
        .map(([nome, quanti]) => `${nome} x${quanti}`)
        .join(', ')
    await scaricaExcel(
      [
        {
          sheet: 'Prenotazioni',
          columns: [{ width: 12 }, { width: 22 }, { width: 28 }, { width: 30 }, { width: 12 }, { width: 8 }, { width: 8 }, { width: 18 }, { width: 24 }, { width: 12 }, { width: 12 }],
          data: [
            rigaIntestazione(['Codice', 'Visitatore', 'Email', 'Itinerario', 'Data', 'Orario', 'N. posti', 'Posti', 'Tariffe', 'Totale', 'Stato']),
            ...uniche.map((r) => [
              r.codice,
              r.utenteNome,
              r.utenteEmail,
              r.tour,
              dataExcel(r.data),
              r.orario,
              r.posti.length,
              r.posti.map((s) => s.numero).join(', '),
              tariffe(r),
              euro(r.totale),
              stato(r).testo,
            ]),
          ],
        },
      ],
      nomeFile('Prenotazioni'),
    )
  } catch (e) {
    console.error(e)
    erroreExport.value = messaggioErrore(e, 'Impossibile creare il file Excel')
  } finally {
    esportando.value = false
  }
}

// La ricevuta è la stessa che scarica il visitatore: se l'ha persa, l'amministratore gliela può ristampare
async function ricevuta(p) {
  try {
    await scaricaRicevuta(p, p.utenteNome)
  } catch (e) {
    console.error(e)
    erroreExport.value = 'Impossibile creare la ricevuta PDF'
  }
}

async function salvata() {
  inModifica.value = null
  await carica() // si resta sulla stessa pagina
}
</script>

<template>
  <section class="page-section active">
    <PageHeader title="Registro prenotazioni" subtitle="Tutte le prenotazioni dei visitatori, dalla più recente">
      <button class="btn-outline" :disabled="esportando || totaleElementi === 0" @click="esporta">
        {{ esportando ? 'Preparo il file…' : '📥 Esporta Excel' }}
      </button>
    </PageHeader>
    <p v-if="errore || erroreTour || erroreExport" class="form-error">{{ errore || erroreTour || erroreExport }}</p>
    <div class="card">
      <div class="tabella-scorrevole">
        <table>
          <thead>
            <tr><th>Codice</th><th>Visitatore</th><th>Itinerario</th><th>Data e orario</th><th>Posti</th><th>Totale</th><th>Stato</th><th></th></tr>
          </thead>
          <tbody>
            <tr v-for="p in prenotazioni" :key="p.id">
              <td><strong class="codice">{{ p.codice }}</strong></td>
              <td>{{ p.utenteNome }}<br /><span class="testo-secondario">{{ p.utenteEmail }}</span></td>
              <td>{{ p.tour }}</td>
              <td style="white-space: nowrap">{{ formatData(p.data) }}<br /><span class="testo-secondario">ore {{ p.orario }}</span></td>
              <td>{{ p.posti.map((s) => s.numero).join(', ') || '—' }}</td>
              <td>{{ formatEuro(p.totale) }}</td>
              <td><span class="badge" :class="stato(p).classe">{{ stato(p).testo }}</span></td>
              <td>
                <div class="azioni-riga">
                  <button class="btn-outline" :title="`Ristampa la ricevuta ${p.codice}`" @click="ricevuta(p)">📄 Ricevuta</button>
                  <button v-if="p.stato === 'CONFERMATA' && !p.passata" class="btn-outline" :disabled="!tours.length" @click="inModifica = p">
                    Modifica
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="!caricamento && prenotazioni.length === 0"><td colspan="8" class="empty-state">Nessuna prenotazione.</td></tr>
          </tbody>
        </table>
      </div>
      <PaginationBar
        v-if="totaleElementi > 0"
        nome="Prenotazioni"
        :pagina="pagina"
        :dimensione="dimensione"
        :totale-elementi="totaleElementi"
        :totale-pagine="totalePagine"
        :disabilitata="caricamento"
        @pagina="vaiAPagina"
        @dimensione="cambiaDimensione"
      />
    </div>
    <ReservationEditModal v-if="inModifica" :prenotazione="inModifica" :tour="tourDi(inModifica)" @close="inModifica = null" @salvata="salvata" />
  </section>
</template>
