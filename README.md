# ⛤ ARCANUM — Esoteric Engine v2.2
### DSLV.TECH

Un calcolatore esoterico interattivo che combina numerologia pitagorica, tarocchi e mappatura cosmica. Inserisci nome e data di nascita per ottenere la tua decrittazione vibrazionale completa.

---

## ✦ Funzionalità

- **Matrice Numerologica** — Life Path, Expression, Soul Urge, Personality con descrizioni approfondite e una sintesi "In chiaro" in linguaggio semplice
- **Identità Cosmica** — Segno zodiacale occidentale, zodiaco cinese, chakra dominante, pietra portafortuna. Lo zodiaco cinese segue il **Capodanno lunare** (tabella 1900–2100): chi nasce a gennaio o inizio febbraio ottiene l'animale corretto, non quello dell'anno solare
- **Carta del Giorno** — Arcano estratto algoritmicamente in base alla data corrente
- **Cicli Personali** — Anno, Mese e Giorno personale calcolati sulla data odierna: cambiano nel tempo, un motivo per tornare ogni giorno
- **Mazzo completo, 78 arcani** — i 22 Arcani Maggiori e i 56 Minori (Bastoni, Coppe, Spade, Denari: Asso→Dieci più Fante, Cavaliere, Regina, Re), ciascuno con nome, essenza, parola chiave, chiave esoterica e sintesi "In chiaro" nelle tre lingue. I significati dei Minori seguono la tradizione **Rider-Waite-Smith**
- **Quattro stese** — selettore sopra il tavolo: **I Tre Sigilli** (Passato / Presente / Futuro), **I Quattro Semi** (azione, emozioni, mente, materia), **Croce Celtica** (dieci posizioni, disposte come la croce e il bastone della tradizione) e **Sì o No** (una carta, con verdetto). Ogni stesa ha la sua estrazione, stabile per la stessa persona, e la sua lettura narrativa
- **Tavolo compatto su schermo stretto** — sotto i 1040px la Croce Celtica (e sotto i 560px i Quattro Semi) passa a mini-carte che **conservano la figura della stesa**: la croce resta una croce, il bastone resta una colonna. Il significato per esteso si apre in un pannello sotto il tavolo, una carta alla volta, con avanti/indietro fra quelle già girate. Su un telefono da 375px la Croce Celtica scende da **3288px (quattro schermate) a 953px**, pannello di dettaglio compreso
- **Sì / No con una domanda vera** — scrivi la domanda e la risposta nasce dalla polarità della carta, ribaltata dal rovesciamento: il Sole dritto risponde sì, rovesciato no; le carte ambivalenti restano "dipende". La domanda entra nel seme, quindi il responso resta fisso (richiedi e ottieni la stessa carta, condividi il link e chi lo apre vede la stessa) ma è fisso **alla domanda**, non alla persona: domande diverse, carte diverse. La stessa domanda scritta con altra punteggiatura o maiuscole è la stessa domanda. La polarità vive in `ARCANA_META`, non nei testi, così il responso non cambia con la lingua
- **Lettura progressiva** — nella Croce Celtica la narrazione della croce compare con le prime sei carte e quella del bastone si aggiunge con le ultime quattro: non serve girare dieci carte prima di leggere una frase
- **La Lettura** — sintesi interpretativa che collega i quattro numeri tra loro (direzione vs manifestazione, anima vs personalità) e intreccia le carte estratte in un'unica narrazione, con un testo dedicato per ogni stesa (appare dopo aver girato tutte le carte)
- **Analisi di Compatibilità** — Score vibrazionale tra due soggetti (opzionale)
- **Il Codice degli Arcani** — la Sequenza Sacra 0→XXI con la chiave esoterica di ogni arcano (tradizione egizio-occulta) e la **frase iniziatica** che le lega in un unico racconto del cammino dell'anima, seguita dai quattro semi dei Minori **a fisarmonica**: chiusi mostrano seme, elemento, ambito e numero di carte, e si apre solo quello che interessa (`<details>` nativo, quindi funziona da tastiera e viene annunciato come espandibile senza una riga di script). Ogni arcano estratto e la Carta del Giorno hanno anche una sintesi "In chiaro"
- **Memoria opt-in e ritorno quotidiano** — la Carta del Giorno cambia ogni giorno ma finora andava riscoperta ricompilando il modulo. Una casella (mai spuntata di suo) fa ricordare la lettura a **questo** browser: al ritorno un pannello ti accoglie con la data di oggi e riapre la lettura nella lingua e nella stesa che avevi lasciato. Nome e data non lasciano il dispositivo, "Dimentica questi dati" li cancella subito e **"Purga Dati" li cancella davvero**
- **Multilingua IT / EN / ES** — selettore in alto a destra, rilevamento automatico dalle preferenze di lingua del browser e memoria della scelta
- **Doppio tema** — ⛤ *Occult / Dark* e ❦ *Manoscritto Alchemico*, commutabili a runtime e persistenti. Ogni tema definisce anche l'inchiostro dei glifi, oro su nero o seppia scura sulla carta
- **Glossario Esoterico** — sezione collassabile che spiega in linguaggio semplice i termini della lettura (Sentiero di Vita, Espressione, Arcani, Chakra…), in tutte e tre le lingue
- **Condivisione** — genera un permalink che riapre la stessa lettura (nome, data, lingua ed eventuale compatibilità); usa il menu di condivisione nativo su mobile o copia il link negli appunti. I parametri viaggiano nel **fragment** (`#…`), che i browser non trasmettono mai al server: nome e data di nascita non finiscono nei log di accesso né nell'header `Referer`

## ✧ Note tecniche

- Zero dipendenze a runtime, nessun build step. `index.html` è l'app completa.
- **Nessuna richiesta a terze parti**: i font sono self-hostati in `fonts/`. Nessun IP dei visitatori raggiunge un CDN — rilevante per il GDPR — e la PWA rende correttamente anche a installazione offline a freddo. I quattro font sono sotto **SIL Open Font License 1.1**: il testo integrale di ogni licenza e le attribuzioni sono in `fonts/`, come la licenza richiede per la redistribuzione.
- **Estrazioni deterministiche ma uniformi**: il seme è un hash FNV-1a del nome normalizzato + data (l'ordine delle parole conta, gli spazi doppi no), mescolato con un PRNG mulberry32. La stessa persona ottiene sempre gli stessi Sigilli — quindi i permalink restano validi — mentre la Carta del Giorno deriva dall'hash del giorno di calendario, così cambia davvero ogni giorno per ogni Sentiero di Vita. Ogni stesa oltre alla prima qualifica il seme col proprio nome, così le quattro stese danno quattro letture indipendenti e ognuna resta stabile nel tempo.
- **Un link incollato a scheda aperta funziona**: cambiare solo il frammento è una navigazione nello stesso documento, quindi nulla si ricarica e chi riceve il link resterebbe davanti alla propria vecchia lettura. Un gestore di `hashchange` riapre la lettura condivisa — e distingue un permalink dalle ancore di sezione della barra di navigazione, che sono frammenti anche loro.
- **La polarità del Sì/No è argomentata carta per carta**, non tarata su una percentuale: il Papa consiglia, gli Amanti mettono davanti a una scelta, la Ruota gira — nessuno dei tre dice sì. Fanti e Cavalieri annunciano e non decidono. Letti prima come assensi, facevano rispondere "sì" al 47% e "dipende" al 22%; ora la distribuzione è 39 / 30 / 31, e un test impedisce che qualunque responso scenda sotto il 20% o superi il 45%.
- **I permalink di ieri restano quelli di ieri**: passando da 22 a 78 carte il mescolamento cambia, quindi un link condiviso prima degli Arcani Minori mostrerebbe carte diverse a chi lo apre oggi. I link nuovi portano `v=2` (mazzo completo) e, se serve, `s=<stesa>`; un link senza `v` viene riprodotto sul mazzo originale di 22 carte, con una nota che lo dichiara. La dimensione del mazzo è quindi un dato della lettura, non una costante del codice — e un test conserva le carte esatte di tre letture storiche come valori d'oro.
- **Tipografia responsive misurata**: la matrice numerologica è una griglia **2×2**, non una riga di quattro. La spiegazione di ogni numero è sempre visibile — prima era trasparente finché il mouse non ci passava sopra, quindi su un desktop le quattro schede erano scatole con un terzo di vuoto in fondo e su un tablet quel testo non si rivelava mai — e con il testo visibile quattro colonne danno **30 caratteri per riga** dentro un contenitore da 1100px: per arrivare a 45 ne servirebbero 1372, quindi la riga da quattro è incompatibile con la misura, non solo stretta. A due colonne la misura è **62-67 caratteri**. Sotto i 560px si scende a **una colonna** (45-47 caratteri: a due, sullo stesso schermo, non si superavano i 34, e a 375px si scendeva a 20). Le carte identità restano a due colonne perché contengono due o tre parole ciascuna.
- **I glifi sono tutti la stessa incisione**: i simboli degli arcani, dell'identità e della carta del giorno arrivano dalle tavole dati come emoji, che il sistema operativo disegna a colori pieni — un cavallo marrone, un diamante azzurro, una fiamma arancione in mezzo a una tavolozza di oro su nero. Un solo filtro (`--ink-glyph`, ridefinito dal tema in inchiostro scuro sulla pergamena) li riporta tutti allo stesso metallo, così un'emoji e un glifo monocromatico si leggono allo stesso modo. I segni zodiacali portano il selettore di presentazione testuale `U+FE0E`, senza il quale Apple li disegna come badge pieni. I sette chakra erano sette **pallini colorati** — l'unica cosa che distingueva un chakra dall'altro era la tinta: ora sono gli **yantra** della tradizione (triangolo verso il basso per Muladhara, falce per Svadhisthana, triangolo di fuoco per Manipura, esagramma per Anahata, cerchio per Vishuddha, cerchio col punto per Ajna, stella del loto per Sahasrara), glifi di testo che prendono il colore del tema invece di imporre il proprio.
- **Scala tipografica fluida**: i corpi display (il nome sulla lettura, il titolo del pannello, i numeri della matrice) sono `clamp()` invece di tre tappe fisse ai breakpoint, quindi non c'è più il salto di 16px fra 900 e 901 pixel. Agli estremi i valori coincidono con quelli di prima: 30px sul telefono, 52px sul desktop.
- **La pergamena ha una fibra**: due trame incrociate in testa alla pila di gradienti del tema Manoscritto. Sono gradienti CSS, non un'immagine: nessuna richiesta in più e nessun byte nel pacchetto offline.
- **Spezzatura del testo curata**: `text-wrap: balance` su titoli, etichette e pulsanti (nessuna parola isolata sull'ultima riga), `text-wrap: pretty` sui paragrafi, sillabazione automatica come rete di sicurezza nelle colonne strette con `hyphenate-limit-chars: 7 3 3`. Nessuna parola viene mai troncata senza trattino, verificato a 320px e 375px in tutte e tre le lingue.
- **Una sola soglia per il tavolo compatto**: i breakpoint vivono in `COMPACT_MQ` nel JS, che assegna al tavolo la classe `board-compact`; il CSS reagisce alla classe. Così il momento in cui il tavolo si rimpicciolisce e il momento in cui compare il pannello di dettaglio non possono divergere.
- Animazioni ottimizzate: particelle scalate sul viewport, pausa automatica a tab nascosta, rispetto di `prefers-reduced-motion`.
- Accessibilità di livello **WCAG AAA** come standard: contrasto testo ≥7:1 su entrambi i temi, target touch ≥44px, interlinea ≥1.5, heading semantici, label collegate, navigazione da tastiera dei tarocchi, `aria-live` sul loader, `prefers-reduced-motion`, validazione degli input.
- **Nessuna raccolta di dati**: l'unica cosa che può essere conservata è la lettura che *tu* chiedi di ricordare, in `localStorage`, su quel solo dispositivo, cancellabile da due punti dell'interfaccia. Restano lì anche tema e lingua. Nient'altro viene scritto, e nulla raggiunge un server.
- **Disclaimer** in tutte e tre le lingue nel footer, quindi visibile sia sulla schermata di input sia sulla lettura: opera creativa a scopo ricreativo, non consulenza medica, psicologica, legale o finanziaria.
- Meta tag SEO / Open Graph inclusi.
- **PWA installabile e offline**: `manifest.webmanifest` + service worker (`sw.js`) e icone. Una volta pubblicata su HTTPS, l'app può essere "aggiunta alla schermata Home" e funziona senza connessione.

---

## ⚙️ Utilizzo

Apri `index.html` direttamente nel browser per l'uso locale. Per le funzioni PWA (installazione, offline) e la condivisione con permalink servono un contesto HTTPS: pubblica la cartella su GitHub Pages (o qualsiasi hosting statico).

### File del progetto

- `index.html` — l'app completa
- `fonts/` — 18 woff2 self-hostati (~212 KB) più le licenze OFL e le attribuzioni (`fonts/README.txt`)
- `manifest.webmanifest`, `sw.js`, `icon-*.png` — supporto PWA
- `ACCESSIBILITA-AAA.md` — checklist per l'audit di accessibilità
- `test/`, `tools/`, `package.json` — suite di test e script di build; **non vengono pubblicati**
- `.github/workflows/deploy.yml` — test + deploy automatici su GitHub Pages

---

## 🧪 Test

Nessuna dipendenza da installare: la suite gira con il runner integrato di Node (≥ 18).

```bash
npm test
```

I test caricano il vero `<script>` di `index.html` in un contesto `vm` con un DOM stub, quindi non possono divergere dall'app: se lo script solleva un'eccezione al caricamento, la suite fallisce subito. Coprono numerologia, zodiaco occidentale e cinese, estrazioni delle carte (uniformità con chi-quadro su tutte e 78, determinismo, collisioni, fedeltà del mazzo storico), il verdetto Sì/No e il suo ribaltamento, la corrispondenza fra carte estratte e posizioni dichiarate da ogni stesa, validazione, parità dei tre dizionari, permalink e integrità degli asset.

La suite comprende un **correttore di bozze automatico** (`test/copy.test.mjs`): costruisce ogni frase che l'app può davvero produrre — ciascun segnaposto riempito a turno con ognuna delle 78 chiavi, dritta e rovesciata, nelle tre lingue, oltre alla Carta del Giorno e alla lettura numerologica — e la rilegge come farebbe un correttore: segnaposto rimasti, spazi doppi, spazio prima della punteggiatura, parole ripetute e **preposizioni non articolate**. Sono oltre quattromila frasi in un decimo di secondo. È il test che avrebbe intercettato subito `parla di l'alleanza`: la frase è corretta nel sorgente e sbagliata solo per alcune delle 78 carte possibili.

> Nota per chi lo estende: i confini di parola vanno espressi con `\p{L}`, non con `\b`. In JavaScript `\w` si ferma all'ASCII, quindi `actúa el triunfo` contiene un `\b` proprio davanti alla sua ultima `a` e una regola basata su `\b` ci legge una preposizione che non c'è — e all'inverso non vede `porta la`. Il primo falso positivo l'ha prodotto questo test alla sua prima esecuzione.

```bash
npm run test:mutation
```

Reintroduce uno per uno i bug realmente accaduti in una copia usa-e-getta di `index.html` e verifica che la suite diventi rossa. Serve a impedire che i test si atrofizzino: una suite verde su un file sano non dimostra nulla se non fallisce mai su un file rotto.

---

## 🌐 Pubblicazione (GitHub Pages via Actions)

Il deploy è automatico: a ogni push su `main` il workflow esegue i test e, solo se passano, pubblica il sito.

**Configurazione, una volta sola:**

1. Vai su **Settings → Pages**
2. Alla voce **Source** scegli **GitHub Actions** (non "Deploy from a branch")
3. Fai push su `main`

```bash
git push origin main
```

Il sito sarà live su `https://<utente>.github.io/arcanum/`.

### Cosa viene pubblicato

`tools/build-site.mjs` assembla `_site/` con una **allowlist esplicita**: solo `index.html`, i file PWA, le icone e `fonts/` (font + licenze OFL) — 29 file. `package.json`, `test/`, `tools/`, i `.md` e i backup non finiscono online. L'allowlist è la scelta giusta rispetto a un elenco di esclusioni: un file aggiunto in futuro dev'essere nominato per raggiungere il web, non escluso per restarne fuori.

Per vedere in anticipo esattamente cosa verrà pubblicato:

```bash
npm run preview
```

> **Nota:** questo li toglie dal *sito*, non dal *repository*. Se il repo è pubblico — condizione necessaria per GitHub Pages nel piano gratuito — `test/` e `tools/` restano comunque leggibili su GitHub. Per nasconderli del tutto servirebbe un repo privato (Pages richiede un piano a pagamento) oppure spostarli in un repo separato.

Non c'è alcun build step per l'app: i file vengono copiati così come sono, quindi `_site/index.html` è byte per byte il file che modifichi.

---

## 🛠 Stack

`HTML5` · `CSS3` · `Vanilla JS` · `Canvas API` · font self-hostati (SIL OFL 1.1)

---

*DSLV.TECH — All rights reserved*
