/**
 * The emails, built from blocks: greeting, request, a paragraph for the broker's category,
 * access and notification, jurisdiction (outside the EU), identification, deadline and remedies.
 * Firm, never threatening: every consequence named is a real one (GDPR art. 12, 77, 82).
 */
import type { Broker, Category, Lang, Profile } from './types';
import type { Mail } from './mailto';

export type Kind = 'request' | 'reminder';

const EXTRA: Record<Category, Record<Lang, string>> = {
  marketing: {
    it: 'Questo comprende i dati che avete ottenuto da terzi, i segmenti di pubblico e le deduzioni su di me, e le copie fornite ai vostri clienti e partner. Vi chiedo di inserirmi nella vostra lista di soppressione, così che i miei dati non vengano reimportati da altre fonti.',
    en: 'This includes data obtained from third parties, audience segments and inferences about me, and copies provided to your clients and partners. Please add me to your suppression list so that my data is not re-imported from other sources.',
  },
  adtech: {
    it: "Questo comprende ogni identificativo collegato a me: cookie ID, ID pubblicitari dei dispositivi (IDFA/GAID), versioni cifrate (hash) dei miei indirizzi email, profili basati sull'indirizzo IP e segmenti di pubblico. Vi chiedo di inserirmi nella vostra lista di soppressione.",
    en: 'This includes every identifier linked to me: cookie IDs, mobile advertising IDs (IDFA/GAID), hashed versions of my email addresses, IP-based profiles and audience segments. Please add me to your suppression list.',
  },
  b2b: {
    it: 'Questo comprende il mio profilo professionale, email e telefono di lavoro, ruolo e azienda. Vi chiedo di cancellarli dal vostro database e dai dati forniti ai clienti, e di sopprimerli da raccolte future.',
    en: 'This includes my professional profile, business email and phone number, job title and company. Please delete them from your database and from data supplied to customers, and suppress them from future collection.',
  },
  people: {
    it: 'Vi chiedo di rimuovere dal vostro sito e dai risultati di ricerca ogni scheda che mi riguarda, comprese quelle con indirizzi, numeri di telefono e parenti, e di non vendere né condividere più i miei dati.',
    en: 'Please remove from your website and search results every listing about me, including records showing my current or past addresses, phone numbers and relatives, and stop selling or sharing my data.',
  },
  credit: {
    it: 'Nella misura in cui non siete tenuti per legge a conservarli, cancellate i miei dati. In ogni caso mi oppongo al loro uso per marketing, profilazione e vendita di liste (art. 21).',
    en: 'To the extent you are not legally required to keep them, erase my data. In any case I object to their use for marketing, profiling and list selling (Article 21).',
  },
  face: {
    it: "Questo comprende le immagini del mio volto, i modelli biometrici ricavati e i risultati di ricerca che le mostrano. Il trattamento di dati biometrici senza il mio consenso esplicito viola l'art. 9.",
    en: 'This includes images of my face, any biometric templates derived from them and search results showing them. Processing biometric data without my explicit consent breaches Article 9.',
  },
};

const JURISDICTION: Record<Lang, string> = {
  it: "Anche se la vostra società ha sede fuori dall'Unione europea, il GDPR vi si applica ai sensi dell'art. 3, par. 2, perché trattate dati di una persona che si trova nell'Unione. Se avete un rappresentante nell'UE (art. 27), inoltrategli questa richiesta.",
  en: 'Although your company is established outside the European Union, the GDPR applies to you under Article 3(2), because you process the personal data of a person located in the Union. If you have an EU representative under Article 27, please forward this request to them.',
};

const NO_ID: Record<Lang, string> = {
  it: "Non chiedetemi documenti d'identità se non strettamente necessario (artt. 11 e 12): i dati qui sopra bastano a identificarmi. Rispondete all'indirizzo da cui scrivo.",
  en: 'Please do not ask for an identity document unless strictly necessary (Articles 11 and 12): the information above is enough to identify me. Please reply to the address I am writing from.',
};

/** Only the fields the visitor filled in, one per line. */
export function identification(p: Profile, lang: Lang): string {
  const it = lang === 'it';
  const rows: [string, string][] = [
    [it ? 'Nome' : 'Name', p.name],
    [it ? 'Altri nomi' : 'Other names', p.otherNames],
    [it ? 'Email' : 'Email addresses', p.emails.join(', ')],
    [it ? 'Telefono' : 'Phone numbers', p.phones.join(', ')],
    [it ? 'Indirizzo' : 'Address', [p.address, p.city].filter(Boolean).join(', ')],
    [it ? 'Indirizzi precedenti' : 'Previous addresses', p.previousAddresses],
    [it ? 'Data di nascita' : 'Date of birth', p.birthDate],
    [it ? 'Ruolo e azienda' : 'Job title and company', p.job],
    ['Advertising ID (IDFA/GAID)', p.adId],
  ];
  return rows.filter(([, v]) => v.trim()).map(([k, v]) => `- ${k}: ${v.trim()}`).join('\n');
}

const day = (t: number, lang: Lang) => new Date(t).toLocaleDateString(lang === 'it' ? 'it-IT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function letter(b: Broker, p: Profile, lang: Lang, kind: Kind, sentAt?: number): Mail {
  const it = lang === 'it';
  const id = identification(p, lang);
  const to = b.emails;
  const outsideEU = b.region !== 'EU';

  if (kind === 'reminder') {
    const when = sentAt ? day(sentAt, lang) : it ? 'in precedenza' : 'earlier';
    return it
      ? {
          to,
          subject: `SOLLECITO – Richiesta art. 17 GDPR senza risposta – ${p.name}`,
          body: `Spett.le ${b.name},\n\nil ${when} vi ho inviato una richiesta di cancellazione dei miei dati personali ai sensi dell'art. 17 GDPR. Il termine di un mese previsto dall'art. 12 è scaduto senza riscontro.\n\nVi chiedo di darvi seguito entro 7 giorni. Trascorso questo termine presenterò reclamo al Garante per la protezione dei dati personali allegando questa corrispondenza, e valuterò un'azione di risarcimento ai sensi dell'art. 82.\n\nDati per identificarmi:\n${id}\n\nDistinti saluti,\n${p.name}`,
        }
      : {
          to,
          subject: `REMINDER – Unanswered Article 17 GDPR request – ${p.name}`,
          body: `Dear ${b.name} Privacy Team,\n\nOn ${when} I sent you a request to erase my personal data under Article 17 GDPR. The one-month deadline set by Article 12 has expired without a response.\n\nPlease comply within 7 days. After that I will lodge a complaint with the Italian Data Protection Authority (Garante per la protezione dei dati personali), attaching this correspondence, and consider a claim for damages under Article 82.\n\nIdentifying information:\n${id}\n\nKind regards,\n${p.name}`,
        };
  }

  const parts = it
    ? [
        `Spett.le ${b.name},`,
        "ai sensi dell'art. 17 del Regolamento (UE) 2016/679 (GDPR) chiedo la cancellazione senza ingiustificato ritardo di tutti i dati personali che mi riguardano, in qualunque vostro archivio, e mi oppongo ai sensi dell'art. 21 a ogni ulteriore trattamento per finalità di marketing e profilazione.",
        EXTRA[b.category].it,
        "Chiedo inoltre, ai sensi dell'art. 15, di sapere quali dati avete trattato, da quali fonti li avete ottenuti e a chi li avete comunicati, e ai sensi dell'art. 19 di notificare la cancellazione a tutti i destinatari.",
        outsideEU ? JURISDICTION.it : '',
        `Dati per identificarmi, da usare solo per questa richiesta:\n${id}`,
        NO_ID.it,
        "L'art. 12 vi impone di rispondere entro un mese dal ricevimento. In mancanza di riscontro presenterò reclamo al Garante per la protezione dei dati personali (art. 77) e mi riservo di agire in giudizio per il risarcimento dei danni (art. 82).",
        `Distinti saluti,\n${p.name}`,
      ]
    : [
        `Dear ${b.name} Privacy Team,`,
        'Under Article 17 of Regulation (EU) 2016/679 (GDPR) I request the erasure, without undue delay, of all personal data you hold about me in any of your systems, and under Article 21 I object to any further processing for marketing and profiling.',
        EXTRA[b.category].en,
        'Under Article 15 I also request confirmation of which data you processed, where you obtained them and to whom you disclosed them, and under Article 19 that you notify the erasure to every recipient.',
        outsideEU ? JURISDICTION.en : '',
        `Identifying information, to be used for this request only:\n${id}`,
        NO_ID.en,
        'Article 12 requires you to respond within one month of receipt. Failing that, I will lodge a complaint with the Italian Data Protection Authority (Garante per la protezione dei dati personali, Article 77) and I reserve the right to claim damages in court (Article 82).',
        `Kind regards,\n${p.name}`,
      ];

  return {
    to,
    subject: it ? `Richiesta di cancellazione dei dati personali – art. 17 GDPR – ${p.name}` : `Personal data erasure request – Article 17 GDPR – ${p.name}`,
    body: parts.filter(Boolean).join('\n\n'),
  };
}
