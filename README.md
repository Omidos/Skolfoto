# Skolkortet — Lokalt Elevregister, ID-kort & Skåphantering

**Skolkortet** är ett modernt, 100 % lokalt elevregister för skolor och gymnasier byggt med React, TypeScript och Tailwind CSS. All elevdata, alla elevfoton och alla skåpkvittenser lagras lokalt på datorn i **IndexedDB** — helt utan krav på extern server eller molntjänst.

Programmet är särskilt utformat för snabb administration vid terminsstart: importera elevlistor via CSV, fotografera elever direkt via webbkameran, skriv ut liggande CR80 ID-kort direkt till **Magicard Prima 4** utan krångliga kortprogram, hantera skåp och PIN-koder med digital skärmsignatur eller fotokvittens, samt exportera färdiga PDF-rapporter.

---

## Skärmdumpar

### Elevregister — Sökning, klassfilter & skåpstatus
![Elevregister med sökning, klassfilter och saknar skåp-filter](docs/screenshots/elevregister.jpg)

### Fotostudio — Direktfotografering via webbkamera
![Fotostudio med elevkö, 3:4-ansiktsguide och direktkamerafångst](docs/screenshots/fotostudio.jpg)

### ID-kort & Magicard Prima 4 — Liggande CR80-mall & direktutskrift
![ID-kort i CR80-format med mallredigerare, QR/streckkod och Magicard Prima 4-utskrift](docs/screenshots/idkort-prima4.jpg)

### Skåp, PIN-koder & Digital Kvittens
![Kvittensmodal med skärmsignatur och fotokvittens](docs/screenshots/skap-kvittens.jpg)

---

## Funktioner

### Elevregister & Klasskatalog
- **Snabbsökning & filtrering:** Sök i realtid på elevnamn, klass, elev-ID, e-post eller skåpnummer. Filtrera på klass samt status (*Alla*, *Saknar foto*, *Saknar skåp*, *Ej kvitterad*, *Klara*).
- **Tabellvy & Fotogalleri:** Växla mellan en kompakt tabellvy för snabb hantering och ett klassfotogalleri för att se alla elever och deras porträtt samtidigt.
- **Elevkort & snabbredigering:** Klicka på valfri elev för att redigera uppgifter, tilldela skåp, slumpa PIN-kod eller hoppa direkt till Fotostudio och ID-kort.
- **PDF- & CSV-export:** Exportera aktuellt urval eller vald klass som en snygg **PDF-fotokatalog** eller CSV-fil (UTF-8 med BOM för svensk Excel).

### Fotostudio (Webbkamera)
- **Direkt fotografering i gränssnittet:** Välj kamera, spegelvänd bild, justera digital zoom och använd den inbyggda 3:4-ansiktsguiden för jämna passfoton (`600 × 800 px`).
- **Elevkö för klassfotografering:** Filtrera på klass och bocka i *Endast utan foto* — klicka *Spara & nästa elev* för att fotografera en hel klass i rasande tempo.
- **Filuppladdning som reserv:** Ladda upp befintliga bilder om kamera saknas; bilden beskärs automatiskt till exakt 3:4-porträttformat.

### ID-kort & Magicard Prima 4
- **Liggande CR80-mall (`85,6 × 54 mm`):** Inbyggd mallredigerare för skolnamn, underrubrik/läsår, uppladdningsbar logotyp (placerad snyggt till vänster bredvid skolnamnet), profilfärg, valbara fält och sidfot.
- **Offline QR-kod & Code 128-streckkod:** Genererar skarpa koder lokalt kopplade till Elev-ID, Personkod eller Skåpnummer.
- **Skriv ut direkt till Magicard Prima 4 (utan externt kortprogram):** Kantlös `@media print`-utskrift i exakt CR80-storlek (`85,6 × 54 mm`, 0 mm marginaler) riktad direkt mot skrivarens Windows/macOS-drivrutin.
- **CR80 PDF & A4-ark PDF:** Exportera antingen 1 kort per CR80-sida (för utskrift via PDF-läsare till Prima 4) eller A4-ark med 8 kort/sida och skärmärken.
- **Magicard-exportpaket (ZIP):** Packar `magicard_export.csv` (UTF-8 med BOM och valbar bildsökväg som `foto\2401.jpg`), mappen `foto/` samt färdigrenderade **300 DPI PNG-kort** (`1012 × 638 px`) klara för massutskrift.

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
- **Smart CSV-import:** Automatisk avkänning av semikolon (`;`) och kommatecken (`,`), stöd för svenska tecken (`å, ä, ö` i både UTF-8 och Windows-1252), visuell kolumnmappning och dubbletthantering.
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

### v1.2 — Neptunigymnasium, Malmö stad-logga & skåpfilter
- **Malmö stad-logga på ID-kortet:** Logotypen placeras nu på vänstra sidan direkt bredvid skolnamnet i en krispig vit ram — både i skärmförhandsvisningen, vid CR80-direktutskrift, i 300 DPI PNG-export och i PDF.
- **Nytt filter *Saknar skåp*:** Snabbknapp direkt i Elevregistrets filterrad för att omedelbart lista alla elever som saknar tilldelat skåpnummer, med tydlig markering i tabellen.
- **Utökat testregister (Neptunigymnasium):** 24 färdiga testelever i 4 klasser (`NA24A`, `TE24B`, `SA23A`, `EK24A`) med 14 porträttfoton, skåp, PIN-koder och exempelkvittenser för omedelbar testning.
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
- **Kort, koder & dokument:** `jsPDF` (PDF-kataloger, skåprapporter, kvitton, CR80/A4 ID-kort), `JSZip` (Magicard-paket & `foto.zip`), `qrcode`, `JsBarcode` (Code 128)
