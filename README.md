<p align="center">
  <img src="./assets/readme/hero.svg" width="100%"
       alt="ARCANUM — dai un nome e una data di nascita, ottieni numerologia, 78 arcani e una lettura in chiaro">
</p>

<p align="center">
  <a href="https://dslv-tech.github.io/arcanum/"><b>Apri ARCANUM</b></a>
  &nbsp;·&nbsp; un solo file HTML &nbsp;·&nbsp; nessuna dipendenza &nbsp;·&nbsp; nessuna richiesta a terze parti
</p>

<p align="center">
  <img src="./assets/readme/shot-spread-occult.jpg" width="100%"
       alt="La stesa I Tre Sigilli: tre arcani rivelati — Quattro di Coppe, Il Mondo e Il Sole — con posizione, orientamento e significato sotto ogni carta">
</p>

---

## Cos'è

Metti un nome e una data di nascita. ARCANUM calcola i quattro numeri della numerologia
pitagorica, l'identità cosmica, i cicli del giorno, ed estrae le carte da un mazzo completo
di 78 arcani. Ogni risultato ha una descrizione per esteso e una sintesi **"In chiaro"** in
linguaggio semplice, in italiano, inglese e spagnolo.

Gira interamente nel browser: un solo `index.html`, nessun build step, nessun server.

> Opera creativa a scopo ricreativo. Non è consulenza medica, psicologica, legale o finanziaria.

## Cosa trovi dentro

- **Matrice numerologica** — Sentiero di Vita, Espressione, Anima, Personalità
- **Identità cosmica** — segno occidentale, animale cinese (sul Capodanno lunare, tabella 1900–2100, quindi chi nasce a gennaio ottiene l'animale giusto), chakra dominante, pietra portafortuna
- **Carta del Giorno e cicli personali** — anno, mese e giorno: cambiano nel tempo
- **78 arcani** — 22 Maggiori e 56 Minori, con significati nella tradizione Rider-Waite-Smith
- **Quattro stese**, ognuna con la sua lettura narrativa
- **Analisi di compatibilità** fra due soggetti, opzionale
- **Il Codice degli Arcani** — la Sequenza Sacra 0→XXI e i quattro semi dei Minori
- **Glossario** che spiega in parole semplici i termini della lettura

## Le quattro stese

<p align="center">
  <img src="./assets/readme/spreads.svg" width="100%"
       alt="Le figure delle quattro stese: tre carte in fila, quattro carte in fila, la Croce Celtica con sei carte a croce più un bastone di quattro, e una carta sola con il verdetto">
</p>

| Stesa | Carte | Cosa mette in scena |
| --- | --- | --- |
| I Tre Sigilli | 3 | Passato · Presente · Futuro |
| I Quattro Semi | 4 | Azione · Emozioni · Mente · Materia |
| Croce Celtica | 10 | La domanda che merita tempo |
| Sì o No | 1 | Una domanda scritta, un verdetto |

**Sì o No prende una domanda vera.** La risposta nasce dalla polarità della carta, ribaltata
dal rovesciamento: il Sole dritto risponde sì, rovesciato no; le carte ambivalenti restano
"dipende". La domanda entra nel seme, quindi il responso è fisso **alla domanda**, non alla
persona: domande diverse danno carte diverse, e la stessa domanda scritta con altra
punteggiatura o maiuscole resta la stessa domanda.

**La Croce Celtica si legge in due tempi.** La narrazione della croce compare con le prime sei
carte, quella del bastone si aggiunge con le ultime quattro: non serve girarne dieci prima di
leggere una frase.

## Quattordici ranghi, non tredici

I 56 Minori sono quattro semi che vanno dall'Asso al Re, e la corte del tarocco è di quattro
figure: Fante, Cavaliere, Regina, Re. È il Cavaliere la carta che il mazzo da poker ha perso —
lì la corte è di tre, J Q K, e ogni seme si ferma a tredici ranghi.

Da qui una somma che viene scambiata spesso. Nelle 52 carte francesi, con A…K da 1 a 13:

- 1+…+13 = **91** per seme, 91 × 4 = **364** — il numero della vecchia lore del calendario:
  364 + 1 (il jolly) = 365 giorni, 52 carte = 52 settimane, 4 semi = stagioni, 13 ranghi = mesi lunari
- nel tarocco il quattordicesimo rango c'è: 1+…+14 = **105** per seme, 105 × 4 = **420**
- la differenza, 420 − 364 = **56**, è il numero stesso degli Arcani Minori

Nel codice è la stessa cosa: `RANK_ID` elenca quattordici posizioni (`A, 2…10, ♟, ♞, ♛, ♚`) e
ogni carta minore riceve `rank` da 1 a 14 nel suo seme. Le figure prendono in prestito i pezzi
degli scacchi perché un segno si legge uguale in ogni lingua, come i semi delle carte da gioco.

## Perché la stessa persona ottiene sempre la stessa lettura

<p align="center">
  <img src="./assets/readme/seed.svg" width="100%"
       alt="Catena di estrazione: nome più data, hash FNV-1a, seme a 32 bit, PRNG mulberry32, mazzo di 78 carte mescolate, taglio per posizione, la tua stesa">
</p>

Il seme è un hash FNV-1a del nome normalizzato più la data — l'ordine delle parole conta, gli
spazi doppi no — mescolato con un PRNG mulberry32. Ogni stesa qualifica il seme col proprio
nome, quindi le quattro stese danno quattro letture indipendenti e ognuna resta stabile nel
tempo. È per questo che i permalink continuano a funzionare.

La Carta del Giorno deriva invece dall'hash del giorno di calendario: cambia davvero ogni
giorno, per ogni Sentiero di Vita.

**I permalink di ieri restano quelli di ieri.** Passando da 22 a 78 carte il mescolamento
cambia, quindi un link condiviso prima degli Arcani Minori mostrerebbe carte diverse a chi lo
apre oggi. I link nuovi portano `v=2` (mazzo completo) e, se serve, `s=<stesa>`; un link senza
`v` viene riprodotto sul mazzo originale di 22 carte, con una nota che lo dichiara.

## Due temi, un solo inchiostro

<p align="center">
  <img src="./assets/readme/shot-matrix-manuscript.jpg" width="100%"
       alt="La stessa lettura nel tema Manoscritto Alchemico: fondo pergamena, inchiostro seppia, matrice numerologica a due colonne">
</p>

*Occult / Dark* e *Manoscritto Alchemico*, commutabili a runtime e persistenti. Ogni tema
definisce anche l'inchiostro dei glifi: oro su nero, seppia scura sulla pergamena.

I ventidue Maggiori hanno un'illustrazione ciascuno (`arte/`), generata con Gemini nello stile
di una xilografia e ridotta al solo inchiostro: il file è una maschera trasparente, il colore lo
mette il tema. Sul tavolo compatto, dove un'incisione non si leggerebbe, resta il glifo.

I glifi degli arcani sono disegni a tratto, non emoji: `<symbol>` in un unico
sprite SVG — ventuno per i Maggiori (gli Amanti e la Giustizia condividono la bilancia) e
quattro per i semi, uno per seme — che ogni carta richiama con `<use>`, così lo stesso disegno
serve tutte le copie. Nello stesso sprite stanno le quattro figure di corte, i dodici
segni zodiacali e i simboli dei chakra. Il tratto è `currentColor`: prende il colore del tema come qualsiasi
altra linea, senza passare da un filtro. La misura è `1em`, quindi continua a venire dal
corpo del contenitore, e dove le carte si stringono il segno si ingrossa invece di
assottigliarsi fino a sparire.

Prima erano emoji, e un'emoji il sistema operativo la disegna a colori pieni — un cavallo
marrone, un diamante azzurro in mezzo a una tavolozza d'oro. Serviva un filtro CSS per
riportarle tutte allo stesso metallo, e quel filtro le schiacciava su una tavolozza sola.
Resta in piedi solo dove le emoji sono rimaste: la griglia dell'identità, coi segni zodiacali
e gli animali cinesi.

## Il tavolo su un telefono

<p align="center">
  <img src="./assets/readme/shot-celtic-mobile.jpg" width="300"
       alt="La Croce Celtica a 375px: mini-carte che conservano la figura della croce, con il bastone di quattro carte sotto e il contatore 10 / 10">
</p>

Sotto i 1040px la Croce Celtica — e sotto i 560px i Quattro Semi — passa a mini-carte che
**conservano la figura della stesa**: la croce resta una croce, il bastone resta un gruppo a
parte. Il significato per esteso si apre in un pannello sotto il tavolo, una carta alla volta,
con avanti/indietro fra quelle già girate. Su un telefono da 375px la Croce Celtica scende da
**3288px (quattro schermate) a 953px**, pannello di dettaglio compreso.

## Cosa non lascia il tuo dispositivo

- **Nessuna richiesta a terze parti.** I font sono self-hostati in `fonts/`: nessun IP dei visitatori raggiunge un CDN, e la PWA rende correttamente anche a installazione offline a freddo.
- **I permalink viaggiano nel fragment.** I parametri stanno dopo il `#`, che i browser non trasmettono mai al server: nome e data di nascita non finiscono nei log di accesso né nell'header `Referer`.
- **Nessuna raccolta di dati.** L'unica cosa che può essere conservata è la lettura che *tu* chiedi di ricordare, in `localStorage`, su quel solo dispositivo. Restano lì anche tema e lingua. "Dimentica questi dati" li cancella subito e "Chiudi e cancella i dati" fa lo stesso a fine lettura.
- **Accessibilità WCAG AAA come standard** — contrasto ≥7:1 su entrambi i temi, target touch ≥44px, interlinea ≥1.5, navigazione da tastiera dei tarocchi, `prefers-reduced-motion`. La checklist dell'audit è in [`ACCESSIBILITA-AAA.md`](ACCESSIBILITA-AAA.md).

## Usare

Apri `index.html` direttamente nel browser per l'uso locale. Per le funzioni PWA
(installazione, offline) e per la condivisione con permalink serve un contesto HTTPS: pubblica
la cartella su GitHub Pages o su qualsiasi hosting statico.

| File | Cos'è |
| --- | --- |
| `index.html` | l'app completa |
| `fonts/` | 18 woff2 self-hostati (~212 KB) più le licenze OFL e le attribuzioni |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | supporto PWA |
| `test/`, `tools/`, `package.json` | suite di test e script di build — **non vengono pubblicati** |
| `.github/workflows/deploy.yml` | test + deploy automatici su GitHub Pages |

## Test

Nessuna dipendenza da installare: la suite gira con il runner integrato di Node (≥ 18).

```bash
npm test
```

I test caricano il vero `<script>` di `index.html` in un contesto `vm` con un DOM stub, quindi
non possono divergere dall'app: se lo script solleva un'eccezione al caricamento, la suite
fallisce subito. Coprono numerologia, zodiaco occidentale e cinese, estrazioni delle carte
(uniformità con chi-quadro su tutte e 78, determinismo, collisioni, fedeltà del mazzo storico),
il verdetto Sì/No e il suo ribaltamento, la corrispondenza fra carte estratte e posizioni
dichiarate da ogni stesa, validazione, parità dei tre dizionari, permalink e integrità degli
asset.

```bash
npm run test:mutation
```

Reintroduce uno per uno i bug realmente accaduti in una copia usa-e-getta di `index.html` e
verifica che la suite diventi rossa. Serve a impedire che i test si atrofizzino: una suite
verde su un file sano non dimostra nulla se non fallisce mai su un file rotto.

<details>
<summary><b>Il correttore di bozze automatico</b></summary>

<br>

`test/copy.test.mjs` costruisce ogni frase che l'app può davvero produrre — ciascun segnaposto
riempito a turno con ognuna delle 78 chiavi, dritta e rovesciata, nelle tre lingue, oltre alla
Carta del Giorno e alla lettura numerologica — e la rilegge come farebbe un correttore:
segnaposto rimasti, spazi doppi, spazio prima della punteggiatura, parole ripetute e
preposizioni non articolate. Sono oltre quattromila frasi in un decimo di secondo. È il test
che avrebbe intercettato subito `parla di l'alleanza`: la frase è corretta nel sorgente e
sbagliata solo per alcune delle 78 carte possibili.

> **Nota per chi lo estende:** i confini di parola vanno espressi con `\p{L}`, non con `\b`. In
> JavaScript `\w` si ferma all'ASCII, quindi `actúa el triunfo` contiene un `\b` proprio davanti
> alla sua ultima `a` e una regola basata su `\b` ci legge una preposizione che non c'è — e
> all'inverso non vede `porta la`. Il primo falso positivo l'ha prodotto questo test alla sua
> prima esecuzione.

</details>

## Pubblicazione

Il deploy è automatico: a ogni push su `main` il workflow esegue i test e, solo se passano,
pubblica il sito. Configurazione, una volta sola: **Settings → Pages → Source → GitHub
Actions** (non "Deploy from a branch"), poi

```bash
git push origin main
```

Il sito è live su <https://dslv-tech.github.io/arcanum/>.

`tools/build-site.mjs` assembla `_site/` con una **allowlist esplicita**: solo `index.html`, i
file PWA, le icone e `fonts/` — 29 file. L'allowlist è la scelta giusta rispetto a un elenco di
esclusioni: un file aggiunto in futuro dev'essere nominato per raggiungere il web, non escluso
per restarne fuori. Per vedere in anticipo cosa verrà pubblicato:

```bash
npm run preview
```

> Questo li toglie dal *sito*, non dal *repository*. Se il repo è pubblico — condizione
> necessaria per GitHub Pages nel piano gratuito — `test/` e `tools/` restano comunque leggibili
> su GitHub.

<details>
<summary><b>Note tecniche</b></summary>

<br>

- **Tipografia responsive misurata.** La matrice numerologica è una griglia **2×2**, non una riga di quattro. La spiegazione di ogni numero è sempre visibile — prima era trasparente finché il mouse non ci passava sopra, quindi su un desktop le quattro schede erano scatole con un terzo di vuoto in fondo e su un tablet quel testo non si rivelava mai. Con il testo visibile, quattro colonne danno **30 caratteri per riga** dentro un contenitore da 1100px: per arrivare a 45 ne servirebbero 1372, quindi la riga da quattro è incompatibile con la misura, non solo stretta. A due colonne la misura è **62-67 caratteri**; sotto i 560px si scende a **una colonna** (45-47 caratteri). Le carte identità restano a due colonne perché contengono due o tre parole ciascuna.

- **Scala tipografica fluida.** I corpi display (il nome sulla lettura, il titolo del pannello, i numeri della matrice) sono `clamp()` invece di tre tappe fisse ai breakpoint, quindi non c'è più il salto di 16px fra 900 e 901 pixel. Agli estremi i valori coincidono con quelli di prima: 30px sul telefono, 52px sul desktop.

- **Spezzatura del testo curata.** `text-wrap: balance` su titoli, etichette e pulsanti (nessuna parola isolata sull'ultima riga), `text-wrap: pretty` sui paragrafi, sillabazione automatica come rete di sicurezza nelle colonne strette con `hyphenate-limit-chars: 7 3 3`. Nessuna parola viene mai troncata senza trattino, verificato a 320px e 375px in tutte e tre le lingue.

- **Una sola soglia per il tavolo compatto.** I breakpoint vivono in `COMPACT_MQ` nel JS, che assegna al tavolo la classe `board-compact`; il CSS reagisce alla classe. Così il momento in cui il tavolo si rimpicciolisce e il momento in cui compare il pannello di dettaglio non possono divergere.

- **I glifi sono tutti la stessa incisione.** Un solo filtro (`--ink-glyph`, ridefinito dal tema) riporta le emoji delle tavole dati allo stesso metallo. I segni zodiacali portano il selettore di presentazione testuale `U+FE0E`, senza il quale Apple li disegna come badge pieni. I sette chakra erano sette **pallini colorati** — l'unica cosa che distingueva un chakra dall'altro era la tinta: ora sono gli **yantra** della tradizione (triangolo verso il basso per Muladhara, falce per Svadhisthana, triangolo di fuoco per Manipura, esagramma per Anahata, cerchio per Vishuddha, cerchio col punto per Ajna, stella del loto per Sahasrara), glifi di testo che prendono il colore del tema invece di imporre il proprio.

- **La polarità del Sì/No è argomentata carta per carta**, non tarata su una percentuale: il Papa consiglia, gli Amanti mettono davanti a una scelta, la Ruota gira — nessuno dei tre dice sì. Fanti e Cavalieri annunciano e non decidono. Letti prima come assensi, facevano rispondere "sì" al 47% e "dipende" al 22%; ora la distribuzione è 39 / 30 / 31, e un test impedisce che qualunque responso scenda sotto il 20% o superi il 45%. La polarità vive in `ARCANA_META`, non nei testi, così il responso non cambia con la lingua.

- **Un link incollato a scheda aperta funziona.** Cambiare solo il frammento è una navigazione nello stesso documento, quindi nulla si ricarica e chi riceve il link resterebbe davanti alla propria vecchia lettura. Un gestore di `hashchange` riapre la lettura condivisa — e distingue un permalink dalle ancore di sezione della barra di navigazione, che sono frammenti anche loro.

- **La pergamena ha una fibra.** Due trame incrociate in testa alla pila di gradienti del tema Manoscritto. Sono gradienti CSS, non un'immagine: nessuna richiesta in più e nessun byte nel pacchetto offline.

- **Il Codice degli Arcani si apre a fisarmonica.** I quattro semi dei Minori, chiusi, mostrano seme, elemento, ambito e numero di carte; si apre solo quello che interessa. È un `<details>` nativo, quindi funziona da tastiera e viene annunciato come espandibile senza una riga di script.

- **Memoria opt-in.** Una casella, mai spuntata di suo, fa ricordare la lettura a *questo* browser: al ritorno un pannello accoglie con la data di oggi e riapre la lettura nella lingua e nella stesa lasciate.

- Animazioni solo dove spiegano qualcosa (una carta che si gira, un pannello che si apre), nessuna in ciclo oltre all'indicatore di caricamento, con rispetto di `prefers-reduced-motion`.

- I quattro font sono sotto **SIL Open Font License 1.1**: il testo integrale di ogni licenza e le attribuzioni sono in `fonts/`, come la licenza richiede per la redistribuzione.

- Meta tag SEO / Open Graph inclusi. Disclaimer in tutte e tre le lingue nel footer, quindi visibile sia sulla schermata di input sia sulla lettura.

</details>

## Stack

`HTML5` · `CSS3` · `Vanilla JS` · font self-hostati (SIL OFL 1.1)

---

<p align="center"><sub>DSLV.TECH — All rights reserved</sub></p>
