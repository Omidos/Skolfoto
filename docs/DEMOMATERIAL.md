# Fiktivt demomaterial

**Allt medföljande demomaterial är fiktivt.** Skolkortet Demo är en påhittad skola.
De 40 eleverna, 36 AI-genererade porträtten, personkoderna, e-postadresserna,
klasserna, skåpen, PIN-koderna och kvittenserna representerar inga verkliga personer
eller skolor. Adresserna använder den reserverade domänen `example.invalid`.
Personkoderna har formatet `DEMO-NN`. Den generiska boklogotypen tillhör inte någon skola.
Demokort är tydligt märkta som inte giltig legitimation även i utskrift och PNG/PDF-export.

Egna importerade eller ändrade uppgifter kan vara verkliga. De ska inte betraktas
som fiktiva enbart för att de visas i Skolkortet. Befintliga lokala elevregister
raderas inte av integritetsuppdateringen. Äldre lokala demodata kan vid behov
laddas om i Import & Lagring; säkerhetskopiera egna uppgifter först eftersom
demoladdningen använder exempelregistrets fasta elev-ID:n. Äldre interna
IndexedDB-inställningsnycklar och kortmallens layout-ID har behållits
för kompatibilitet. Tidigare commits ändras inte.

## Verifiering

Kontrollerat med Node 24, TypeScript och Vite, 30 december 2026:
- `npm run lint` och `npm run build` godkända.
- I en ren webbläsarprofil: 40 demoposter, 36 foton, unika demokoder och endast
  adresser inom `example.invalid`; fiktivitetsmärkning på alla medföljande poster.
- Elevregister, fotostudio, bildzoom, kortmall och kvittensdialog verifierade
  i Chromium; skärmbilder i README är från den aktuella appen.
- Magicard-exportpaket med 300 DPI-kortbild och en CR80-PDF skapade. Demomärkning
  verifierad på förhandsvisning och exporterad kortbild.
- Mobilvy 390 × 844 utan horisontell överbredd; inga JavaScript-sidfel under testet.

Fysisk kortskrivare och kamera har inte hårdvarutestats. Den befintliga
npm-beroendekonflikten mellan Vite och esbuild gjorde att installationen
för verifieringen kördes med `npm install --legacy-peer-deps`. Projektets
beroenden och funktioner har inte bytts ut.
