# Skol-ID — Lokalt Elevregister, ID-kort & Skåphantering

> **FIKTIVT DEMOMATERIAL:** Alla medföljande elever, elevuppgifter, foton, skola, e-postadresser, kort, PIN-koder och kvittenser är påhittade och avser inte verkliga personer eller någon verklig skola. Porträtten är AI-genererade. Demokorten är inte giltiga legitimationer. E-postadresserna använder den reserverade domänen `example.invalid`. Egna importerade uppgifter är inte del av demomaterialet. Se [demomaterial och verifiering](docs/DEMOMATERIAL.md).

**Skolkortet** är ett modernt, 100 % lokalt elevregister för skolor och gymnasier (förkonfigurerat med **Skolkortet Demo**, en fiktiv skola) byggt med React, TypeScript och Tailwind CSS. All elevdata, alla elevfoton och alla skåpkvittenser lagras lokalt på datorn i **IndexedDB** — helt utan krav på extern server eller molntjänst.

Programmet är utformat för snabb administration vid terminsstart: importera elevlistor via CSV, fotografera elever direkt via webbkameran, skriv ut liggande CR80 ID-kort direkt till **Magicard Prima 4** utan krångliga kortprogram, hantera skåp och PIN-koder med digital skärmsignatur eller fotokvittens, samt skriv ut hela klassen på ett enda A4-ark för lärarna.

---

## Skärmdumpar

Samtliga skärmdumpar nedan visar fiktiva demodata.

### Elevregister — Kompakt fotogalleri (standardvy), filter & A4-PDF
![Elevregister med kompakt fotogalleri som standardvy, klassfilter och enkel sammanfattningsrad](docs/screenshots/elevregister.jpg)

### Apple TV-inspirerad bildzoom (Lightbox)
![Inzoomat elevfoto med Apple TV-inspirerad ljuseffekt, bläddring och snabbknappar](docs/screenshots/bildzoom-appletv.jpg)

### Fotostudio — Direktfotografering via webbkamera
![Fotostudio med elevkö, 3:4-ansiktsguide och direktkamerafångst](docs/screenshots/fotostudio.jpg)

### ID-kort & Magicard Prima 4 — neutral CR80-demodesign
![Fiktivt CR80 ID-kort med neutral demolotyp, UTB-ID, streckkod och Magicard Prima 4-utskrift](docs/screenshots/idkort-prima4.jpg)

### Skåp, PIN-koder & Digital Kvittens
![Kompakt skåpvy och centrerad kvittenspopup med digital skärmsignatur](docs/screenshots/skap-kvittens.jpg)

---

## Funktioner

### Elevregister, Kompakt Fotogalleri & A4-utskrift för lärare
- **Snabbsökning & filtrering:** Sök i realtid på elevnamn, klass, elev-ID (`UTB...`), e-post eller skåpnummer. Filtrera på klass samt status (*Alla*, *Saknar foto*, *Saknar skåp*, *Ej kvitterad*, *Klara*).
- **Kompakt Fotogalleri som standard & Tabellvy:** Elevregistret öppnas direkt i det kompakta fotogalleriet (6–8 passfoton per rad på datorskärm) med slimmad topp- och filterlist så elevbilderna syns direkt högst upp utan skrollning. Växla enkelt till tabellvy vid behov.
- **Apple TV-inspirerad bildzoom (Lightbox):** Klicka på valfri elevbild (i fotogalleriet, tabellen eller elevkortet) för en mjuk fjädrande zoomeffekt från miniatyrbilden med 3D-lutning, ljusskimmer och piltangentsbläddring mellan klasskamraterna.
- **Centrerad Elev-popup:** Klicka på elevens namn för att öppna hela elevkortet som en centrerad popup-modal med alla uppgifter, foto, skåp, PIN-generator och snabbknappar.
- **UTB + initialer som Elev-ID:** Automatiskt förslag av 6-teckens Elev-ID enligt skolstandard (t.ex. `UTBAHG` för Astrid Holmberg) när nya elever skapas eller importeras utan ID.
- **1-sida A4-PDF för lärare & CSV-export:** Exportera vald klass som en kompakt **A4-fotokatalog** (upp till 30 elever per ark, eller 35 för större klasser — så hela klassen får plats på ett enda A4-papper) eller som svensk CSV-fil (UTF-8 med BOM).

### Fotostudio (Webbkamera)
- **Direkt fotografering i gränssnittet:** Välj kamera, spegelvänd bild, justera digital zoom och använd den inbyggda 3:4-ansiktsguiden för jämna passfoton (`600 × 800 px`).
- **Elevkö för klassfotografering:** Filtrera på klass och bocka i *Endast utan foto* — klicka *Spara & nästa elev* för att fotografera en hel klass i högt tempo.
- **Filuppladdning som reserv:** Ladda upp befintliga bilder om kamera saknas; bilden beskärs automatiskt till exakt 3:4-porträttformat.

### ID-kort & Magicard Prima 4
- **Neutral demodesign i CR80 (`85,6 × 54 mm`):** Ljus, modern kortdesign med **egen neutral demolotyp** till vänster bredvid skolnamnet, ren vit vänsterkant, skogsgrön (`#006837`) + ljusblå (`#8BB8E8`) accentlinje, diskret kustvåg i bakgrunden och kort underrubrik (`Läsår 2026/2027`). Kan även växlas till klassisk mörk toppbanner eller valfri profilfärg i mallredigeraren.
- **Offline QR-kod & Code 128-streckkod:** Genererar skarpa koder lokalt kopplade till Elev-ID (`UTB...`), Personkod eller Skåpnummer.
- **Skriv ut direkt till Magicard Prima 4 (utan externt kortprogram):** Kantlös `@media print`-utskrift i exakt CR80-storlek (`85,6 × 54 mm`, 0 mm marginaler) riktad direkt mot skrivarens Windows/macOS-drivrutin.
- **CR80 PDF & A4-ark PDF:** Exportera antingen 1 kort per CR80-sida (för utskrift via PDF-läsare till Prima 4) eller A4-ark med 8 kort/sida och skärmärken.
- **Magicard-exportpaket (ZIP):** Packar `magicard_export.csv` (UTF-8 med BOM och valbar bildsökväg som `foto\UTBAHG.jpg`), mappen `foto/` samt färdigrenderade **300 DPI PNG-kort** (`1012 × 638 px`) klara för massutskrift.

### Skåp, PIN-koder & Kvittenser
- **Skåp- & PIN-hantering:** Tilldela skåpnummer och PIN-koder direkt i tabellen med automatisk dubblettvarning och slumpgenerator för 4-siffriga PIN-koder.
- **Integritetsskydd vid disk:** PIN-koder döljs som `••••` som standard och kan visas individuellt eller tillfälligt.
- **Kvittering på två sätt:**
  1. **Skriv under direkt på skärmen:** Pek-, penn- och musvänlig signaturruta med skolans skåpvillkor.
  2. **Fotografera papperskvittens:** Ta ett foto med kameran eller ladda upp en bild av en påskriven papperskvittens.
- **Kvittens-PDF & Skåprapport:** Ladda ner individuella signerade PDF-kvitton eller en komplett klassrapport över alla skåp och signaturer.

### Lokal databas (IndexedDB), CSV-import & `foto`-mapp
- **100 % lokalt utan server:** All data, foton och kvittenser lagras i webbläsarens **IndexedDB** på hårddisken.
- **Synk till lokal `foto`-mapp:** Koppla en fysisk mapp på datorn (t.ex. `foto`) i Chrome/Edge via *File System Access API* så skrivs elevbilder (`<ElevID>.jpg`) och kvittenser automatiskt till hårddisken — plus ett-klicks nedladdning av `foto.zip` i alla webbläsare.
- **Smart CSV-import:** Automatisk avkänning av semikolon (`;`) och kommatecken (`,`), stöd för svenska tecken (`å, ä, ö` i både UTF-8 och Windows-1252), visuell kolumnmappning, automatisk `UTB...`-generering om ID saknas och dubbletthantering.
- **Fullständig JSON-backup:** Exportera och återställ hela databasen inklusive foton, kvittenser och kortmall som en enda fil.

---

## Direktutskrift till Magicard Prima 4 (utan gammalt kortprogram)

Du behöver **inte** längre använda gamla, instabila ID-kortprogram (t.ex. äldre CardExchange/TrustID) för att skriva ut elevkort:

1. Se till att endast den vanliga **Windows- eller macOS-drivrutinen för Magicard Prima 4** är installerad på datorn.
2. Gå till **ID-kort & Prima 4** i Skolkortet och välj en elev eller en hel klass under fliken **Utskriftskö**.
3. Klicka på **Skriv ut direkt (CR80 Prima 4)**.
4. Kontrollera inställningarna i utskriftsdialogen första gången:
   - **Skrivare:** `Magicard Prima 4`
   - **Pappersstorlek:** `CR80` (`85,6 × 54 mm`)
   - **Orientering:** `Liggande (Landscape)`
   - **Marginaler:** `Inga (None / 0 mm)`
   - **Skala:** `100 %`
   - **Bakgrundsgrafik:** `På`
5. *Alternativ för helt problemfri batchutskrift:* Klicka på **CR80 PDF (1 kort/sida för Prima 4)** och skriv ut PDF-filen i `Faktisk storlek (100 %)` direkt mot Prima 4-drivrutinen.

> **Tips om Windows-drivrutinen strular:** Hämta den senaste rena skrivardrivrutinen (utan kortprogram) direkt från Magicards supportsida för Prima 4 och ställ in `CR80` som standardpappersformat under *Skrivaregenskaper → Utskriftsinställningar* i Windows, så minns datorn formatet varje gång.

---

## Nyheter & Ändringslogg (Changelog)

### Integritetsuppdatering – neutral demo
- Skolnamn, logotyp, kontaktuppgifter och demomärkning är neutrala. Inga verkliga skolor eller personer representeras.
- Fiktiva personkoder, reserverad e-postdomän och tydlig märkning på demokorten.
- Befintliga lokala elevregister raderas inte; vid behov kan demodata laddas om från Import & Lagring.

### v1.4 — Kompakt topp utan onödig skroll & Fotogalleri som standard
- **Fotogalleri som standardvy:** Elevregistret startar nu direkt i det kompakta fotogalleriet så lärare och administratörer direkt ser elevernas foton.
- **Slimmad topp- och filterlist:** De stora statistikrutorna ovanför listorna i *Elevregister* och *Skåp & Kvittenser* har ersatts med en tunn sammanfattningsrad direkt i verktygsfältet, vilket lyfter upp innehållet direkt i bild utan skrollning.
- **Uppdaterade skärmdumpar:** Nya skärmdumpar för det kompakta fotogalleriet, Apple TV-bildzoomen, demokortet och den centrerade kvittenspopupen.

### v1.3 — Apple TV-bildzoom, centrerad elev-popup, 40 elever & 1-sida A4 för lärare
- **Apple TV-inspirerad bildzoom (Lightbox):** Klick på valfritt elevfoto öppnar nu en inzoomad popup som animeras mjukt ut från den klickade bilden, med 3D-lutning vid musrörelse, diskret ljusskimmer och piltangentsbläddring genom hela klassen.
- **Centrerad Elev-popup:** Klick på elevens namn öppnar nu hela elevkortet som en ren centrerad popup-modal istället för sidopanel.
- **Kompakt Fotogalleri & 1-sida A4-PDF:** Mindre passfoton i 6–8 kolumner i fotogalleriet samt ny A4-PDF för lärare (`5 × 6` = 30 elever per A4-ark, eller `5 × 7` = 35 elever för större klasser) så hela klassen ryms på en sida.
- **UTB + initialer som Elev-ID:** Alla elever använder formatet `UTB` + initialer (t.ex. `UTBAHG`) med automatisk generering vid registrering och CSV-import.
- **Utökat klassregister (40 elever & 36 foton):** 10 elever per klass i 4 klasser (`NA24A`, `TE24B`, `SA23A`, `EK24A`), där 9 av 10 i varje klass har unika studioporträtt och 1 elev per klass saknar foto.
- **Ljus kortdesign:** Ljus kortdesign i skogsgrön (`#006837`) och ljusblå (`#8BB8E8`), ren vit vänsterkant, logotyp till vänster samt renodlad underrubrik (`Läsår 2026/2027`).

### v1.2 — Kortmall, logotyp & skåpfilter
- **logotyp på ID-kortet:** Logotypen placeras på vänstra sidan direkt bredvid skolnamnet — i skärmförhandsvisningen, CR80-direktutskrift, 300 DPI PNG-export och PDF.
- **Nytt filter *Saknar skåp*:** Snabbknapp direkt i Elevregistrets filterrad för att lista elever utan tilldelat skåpnummer.
- **Utskriftsguide för Magicard Prima 4:** Inbyggd checklista direkt i ID-kortsvyn för snabb direktutskrift utan externa kortprogram.

### v1.1 — Testklasser & automatisk initiering
- Lagt till automatisk första-gångs-laddning av testklasser i lokal IndexedDB (med skydd så manuell rensning respekteras).

### v1.0 — Första lanseringen
- Komplett lokalt elevregister med IndexedDB och skandinavisk ljus design med marinblå accent (`#1B365D`).
- CSV-importguide med svensk teckenkodning och kolumnmappning.
- Fotostudio med live webbkamera, 3:4-guide, zoom och lokal `foto`-mappsynk.
- CR80 ID-kortsstudio med QR/Code 128, direktutskrift och Magicard ZIP-paket.
- Skåp- och PIN-hantering med digital skärmsignatur, fotokvittens och PDF-rapporter.

---

## Kom igång lokalt

### Förutsättningar
- [Node.js](https://nodejs.org/) v18 eller senare (endast för att bygga/köra utvecklingsservern — i produktion kan `dist/` köras helt statiskt utan backend).

### Installation & körning

```bash
# 1. Klona repot
git clone <din-github-url>
cd skolkortet

# 2. Installera beroenden
npm install

# 3. Starta lokalt på http://localhost:3000
npm run dev
```

### Bygga för produktion (statisk driftsättning)

```bash
npm run build
```

Den färdiga applikationen hamnar i mappen `dist/` och kan köras lokalt på skolans expeditionsdator eller på intranätet utan någon databasserver.

---

## Teknikstack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Lokal lagring:** Native IndexedDB (`skolkortet-local-db`) + File System Access API (`foto`-mapp)
- **Kort, koder & dokument:** `jsPDF` (A4-fotokataloger, skåprapporter, kvitton, CR80/A4 ID-kort), `JSZip` (Magicard-paket & `foto.zip`), `qrcode`, `JsBarcode` (Code 128)
