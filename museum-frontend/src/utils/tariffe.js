// Regola della tariffa Under 16 (vedi DECISIONS.md, sezione tariffe): la prenotazione resta libera,
// nessun documento o data di nascita viene chiesto online. L'eventuale controllo lo fa il personale all'ingresso.

/** Vero se il nome è quello della tariffa ridotta per i minori di 16 anni. */
export const eUnder16 = (nome) => /under\s*16/i.test(nome ?? '')

export const NOTA_UNDER16 =
  "Tariffa Under 16: per prenotare non serve alcun documento. L'età può essere verificata dal personale all'ingresso: " +
  'se la riduzione non spetta, può essere richiesto il pagamento della differenza.'
