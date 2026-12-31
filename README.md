<p align="center">
  <img src="./assets/readme/hero.jpg" width="100%"
       alt="Arcanum: dai un nome e una data di nascita, ottieni numerologia, 78 arcani e una lettura in chiaro. Accanto, tre carte illustrate: La Stella, La Luna e Il Sole">
</p>

<p align="center">
  <a href="https://dslv-tech.github.io/arcanum/"><b>Apri ARCANUM</b></a>
  &nbsp;·&nbsp; un solo file HTML &nbsp;·&nbsp; nessuna dipendenza &nbsp;·&nbsp; nessuna richiesta a terze parti
</p>

<p align="center">
  <img src="./assets/readme/shot-spread-occult.jpg" width="100%"
       alt="La stesa I Tre Sigilli: tre arcani rivelati, l'Otto di Bastoni, il Dieci di Spade e il Fante di Bastoni, con posizione e significato sotto ogni carta">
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
- **78 arcani** — 22 Maggiori e 56 Minori, tutti illustrati, con significati nella tradizione Rider-Waite-Smith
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

Nel codice è la stessa cosa: `RANK_ID` elenca quattordici posizioni (`A`, da `2` a `10`, `fante`,
`cavaliere`, `regina`, `re`) e ogni carta minore riceve `rank` da 1 a 14 nel suo seme. Le figure
hanno un'incisione ciascuna; in alto, al posto del numero, portano un piccolo segno (pedone,
cavallo, due corone) che si legge uguale in ogni lingua.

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
       alt="La stessa lettura nel tema Manoscritto Alchemico: fondo pergamena, inchiostro seppia, ogni numero accanto alla carta che gli corrisponde">
</p>

*Occult / Dark* e *Manoscritto Alchemico* si alternano con un pulsante e la scelta resta
memorizzata. Le carte sono di carta in entrambi: inchiostro seppia su fondo chiaro, come un
mazzo stampato. Attorno cambia il tavolo, quasi nero con un accento oro oppure pergamena.

**Le illustrazioni sono incisioni** (`arte/`), generate con Gemini nello stile di una
xilografia e ridotte al solo inchiostro su fondo trasparente. I ventidue Maggiori ne hanno una
ciascuno, le sedici figure di corte anche. Le carte da Asso a Dieci sono composte dal codice come
nei mazzi popolari: tanti segni quanti ne dice la carta, da quattro sole incisioni. I Minori
aggiungono una tinta piatta per seme, stampata un filo fuori registro.

La tinta dei Minori è già nel file: se cambiano `--fire`, `--water`, `--air` o `--earth` nel CSS,
vanno ristampati anche i WebP.

**I glifi sono disegni a tratto, non emoji.** Stanno in un unico sprite SVG e ogni punto della
pagina li richiama con `<use>`: quattro per le figure di corte, dodici per lo zodiaco, più
chakra, pietra portafortuna, tema e marchio. I segni cinesi sono invece i caratteri dei dodici
rami terrestri, quelli con cui li scrive il calendario.

Il tratto è `currentColor`, quindi prende il colore del tema come qualsiasi altra linea, senza
filtri. La misura è `1em`, e dove le carte si stringono il segno si ingrossa invece di
assottigliarsi fino a sparire.

## Il tavolo su un telefono

<p align="center">
  <img src="./assets/readme/shot-celtic-mobile.jpg" width="300"
       alt="La Croce Celtica a 375px: mini-carte che conservano la figura della croce, il bastone di quattro carte sotto e il pannello con il significato della carta scelta">
</p>

Sotto i 1040px la Croce Celtica — e sotto i 560px i Quattro Semi — passa a mini-carte che
**conservano la figura della stesa**: la croce resta una croce, il bastone resta un gruppo a
parte. Il significato per esteso si apre in un pannello sotto il tavolo, una carta alla volta,
con avanti/indietro fra quelle già girate. Su un telefono da 375px la Croce Celtica occupa
**circa 970px**, pannello di dettaglio compreso: poco più di una schermata.

## Cosa non lascia il tuo dispositivo

- **Nessuna richiesta a terze parti.** Il carattere dei titoli è self-hostato in `fonts/`, quello di lettura è del sistema: nessun IP dei visitatori raggiunge un CDN, e la PWA rende correttamente anche a installazione offline a freddo.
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
| `arte/` | 46 WebP trasparenti: 22 Maggiori, 16 figure, 4 segni in due versioni (~2,3 MB) |
| `fonts/` | Cinzel in 2 woff2 self-hostati (~40 KB), con licenza OFL e attribuzione |
| `manifest.webmanifest`, `sw.js`, `icon-*.png` | supporto PWA |
| `og.jpg` | l'anteprima mostrata quando si condivide il link |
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
file PWA, le icone, l'anteprima, `fonts/` e `arte/` — 57 file. L'allowlist è la scelta giusta rispetto a un elenco di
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

- **La prima schermata fa già il conto.** Mentre si scrive, il nome si volta in cifre e dal ventaglio dei ventidue Maggiori si alzano le carte che corrispondono al nome e alla data. È la stessa funzione che calcola la lettura, non un'animazione dimostrativa.

- **Titoli fluidi.** I titoli sono `clamp()` invece di tappe fisse ai breakpoint, senza salti in mezzo. Il nome in testa alla lettura si misura da sé e va a capo quando è lungo.

- **Spezzatura del testo curata.** `text-wrap: balance` su titoli, etichette e pulsanti (nessuna parola isolata sull'ultima riga), `text-wrap: pretty` sui paragrafi, sillabazione automatica come rete di sicurezza nelle colonne strette con `hyphenate-limit-chars: 10 4 4`. Nessuna parola viene mai troncata senza trattino, verificato a 320px e 375px in tutte e tre le lingue.

- **Una sola soglia per il tavolo compatto.** I breakpoint vivono in `COMPACT_MQ` nel JS, che assegna al tavolo la classe `board-compact`; il CSS reagisce alla classe. Così il momento in cui il tavolo si rimpicciolisce e il momento in cui compare il pannello di dettaglio non possono divergere.

- **I chakra non si distinguono per il colore.** Erano sette pallini, e l'unica differenza fra l'uno e l'altro era la tinta. Ora sono gli **yantra** della tradizione (triangolo verso il basso per Muladhara, falce per Svadhisthana, triangolo di fuoco per Manipura, esagramma per Anahata, cerchio per Vishuddha, cerchio col punto per Ajna, stella del loto per Sahasrara), disegni dello stesso sprite che prendono il colore del tema invece di imporre il proprio.

- **Le illustrazioni non rallentano l'apertura.** Il service worker si registra dopo il `load` e solo allora mette in cache le incisioni: la prima lettura parte subito e le successive funzionano anche offline.

- **La polarità del Sì/No è argomentata carta per carta**, non tarata su una percentuale: il Papa consiglia, gli Amanti mettono davanti a una scelta, la Ruota gira — nessuno dei tre dice sì. Fanti e Cavalieri annunciano e non decidono. Letti prima come assensi, facevano rispondere "sì" al 47% e "dipende" al 22%; ora la distribuzione è 39 / 30 / 31, e un test impedisce che qualunque responso scenda sotto il 20% o superi il 45%. La polarità vive in `ARCANA_META`, non nei testi, così il responso non cambia con la lingua.

- **Un link incollato a scheda aperta funziona.** Cambiare solo il frammento è una navigazione nello stesso documento, quindi nulla si ricarica e chi riceve il link resterebbe davanti alla propria vecchia lettura. Un gestore di `hashchange` riapre la lettura condivisa — e distingue un permalink dalle ancore di sezione della barra di navigazione, che sono frammenti anche loro.

- **Il Codice degli Arcani si apre a fisarmonica.** I quattro semi dei Minori, chiusi, mostrano seme, elemento, ambito e numero di carte; si apre solo quello che interessa. È un `<details>` nativo, quindi funziona da tastiera e viene annunciato come espandibile senza una riga di script.

- **Memoria opt-in.** Una casella, mai spuntata di suo, fa ricordare la lettura a *questo* browser: al ritorno un pannello accoglie con la data di oggi e riapre la lettura nella lingua e nella stesa lasciate.

- Animazioni solo dove spiegano qualcosa (una carta che si gira, un pannello che si apre), nessuna in ciclo, con rispetto di `prefers-reduced-motion`.

- Cinzel è sotto **SIL Open Font License 1.1**: il testo integrale e l'attribuzione sono in `fonts/`, come la licenza richiede per la redistribuzione. Il testo corrente usa un serif del sistema, quindi cambia un poco da un dispositivo all'altro.

- Meta tag SEO / Open Graph inclusi. Disclaimer in tutte e tre le lingue nel footer, quindi visibile sia sulla schermata di input sia sulla lettura.

</details>

## Stack

`HTML5` · `CSS3` · `Vanilla JS` · font self-hostato (SIL OFL 1.1)

---

<p align="center"><sub>DSLV.TECH — All rights reserved</sub></p>
