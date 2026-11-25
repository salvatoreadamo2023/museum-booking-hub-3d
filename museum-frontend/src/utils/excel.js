import { formatData, oggiIso } from './formatters'

// Export in Excel (.xlsx) fatto nel browser: la libreria si scarica solo quando si preme "Esporta".

export const FORMATO_EURO = '#,##0.00 "€"'
export const FORMATO_DATA = 'dd/mm/yyyy'

/** Cella d'intestazione: grassetto bianco su sfondo ambra, come i colori dell'app. */
export const intestazione = (testo) => ({ value: testo, fontWeight: 'bold', color: '#FFFFFF', backgroundColor: '#B45309' })

/** Riga d'intestazione a partire da una lista di titoli. */
export const rigaIntestazione = (titoli) => titoli.map(intestazione)

/** yyyy-MM-dd -> data Excel (la libreria legge la data in UTC, quindi la creo in UTC). */
export function dataExcel(iso) {
  if (!iso) return null
  const [a, m, g] = iso.split('-').map(Number)
  return { value: new Date(Date.UTC(a, m - 1, g)), type: Date, format: FORMATO_DATA }
}

export const euro = (v) => ({ value: Number(v ?? 0), type: Number, format: FORMATO_EURO })

/** Nome del file con la data di oggi, ad es. "Prenotazioni_25-11-2026.xlsx". */
export const nomeFile = (prefisso) => `${prefisso}_${formatData(oggiIso()).replaceAll('/', '-')}.xlsx`

/**
 * Crea e scarica il file. "fogli" è una lista di { sheet, data, columns } (un foglio per elemento).
 * La prima riga di ogni foglio resta fissa scorrendo.
 */
export async function scaricaExcel(fogli, file) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  await writeXlsxFile(
    fogli.map((f) => ({ stickyRowsCount: 1, ...f })),
    { fontFamily: 'Calibri', fontSize: 11 },
  ).toFile(file)
}
