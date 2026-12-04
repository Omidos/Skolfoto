import { Student } from '../types';

import portraitAstrid from '../assets/images/student_portrait_astrid_1796382820080.jpg';
import portraitLucas from '../assets/images/student_portrait_lucas_1796382819577.jpg';
import portraitMaja from '../assets/images/student_portrait_maja_1796383538271.jpg';
import portraitNoah from '../assets/images/student_portrait_noah_1796395585408.jpg';
import portraitElla from '../assets/images/student_portrait_ella_1796395585297.jpg';
import portraitFilip from '../assets/images/student_portrait_filip_1796407346363.jpg';
import portraitLinnea from '../assets/images/student_portrait_linnea_1796407345650.jpg';
import portraitOliver from '../assets/images/student_portrait_oliver_1796407346531.jpg';
import portraitNora from '../assets/images/student_portrait_nora_1796407347877.jpg';

import portraitAmira from '../assets/images/student_portrait_amira_1796382819373.jpg';
import portraitElias from '../assets/images/student_portrait_elias_1796382822743.jpg';
import portraitOscar from '../assets/images/student_portrait_oscar_1796383539881.jpg';
import portraitKlara from '../assets/images/student_portrait_klara_1796395586477.jpg';
import portraitLiam from '../assets/images/student_portrait_liam_1796395585504.jpg';
import portraitAlva from '../assets/images/student_portrait_alva_1796407349088.jpg';
import portraitVincent from '../assets/images/student_portrait_vincent_1796407349673.jpg';
import portraitStella from '../assets/images/student_portrait_stella_1796407351536.jpg';
import portraitTheo from '../assets/images/student_portrait_theo_plain_1796407430371.jpg';

import portraitFatima from '../assets/images/student_portrait_fatima_1796383539329.jpg';
import portraitViktor from '../assets/images/student_portrait_viktor_1796383540145.jpg';
import portraitFreja from '../assets/images/student_portrait_freja_1796395586792.jpg';
import portraitHugo from '../assets/images/student_portrait_hugo_1796395587793.jpg';
import portraitSelma from '../assets/images/student_portrait_selma_1796407128017.jpg';
import portraitEmil from '../assets/images/student_portrait_emil_1796407429722.jpg';
import portraitAlice from '../assets/images/student_portrait_alice_1796407431393.jpg';
import portraitGustav from '../assets/images/student_portrait_gustav_1796407432680.jpg';
import portraitMolly from '../assets/images/student_portrait_molly_1796407433093.jpg';

import portraitWilma from '../assets/images/student_portrait_wilma_1796407127408.jpg';
import portraitAdam from '../assets/images/student_portrait_adam_1796407128961.jpg';
import portraitEbba from '../assets/images/student_portrait_ebba_1796407129865.jpg';
import portraitYoussef from '../assets/images/student_portrait_youssef_1796407130611.jpg';
import portraitSigne from '../assets/images/student_portrait_signe_1796407129875.jpg';
import portraitMelvin from '../assets/images/student_portrait_melvin_1796407433179.jpg';
import portraitVera from '../assets/images/student_portrait_vera_1796407434513.jpg';
import portraitAxel from '../assets/images/student_portrait_axel_1796407435135.jpg';
import portraitSaga from '../assets/images/student_portrait_saga_1796407436014.jpg';

export const LEGACY_TO_UTB_ID_MAP: Record<string, string> = {
  '2401': 'UTBAHG',
  '2402': 'UTBLNM',
  '2403': 'UTBMLT',
  '2404': 'UTBNBM',
  '2405': 'UTBESG',
  '2411': 'UTBFSG',
  '2406': 'UTBAAR',
  '2407': 'UTBESB',
  '2408': 'UTBOFG',
  '2409': 'UTBKAN',
  '2410': 'UTBLEM',
  '2412': 'UTBALT',
  '2301': 'UTBFHN',
  '2302': 'UTBVWN',
  '2303': 'UTBFEM',
  '2304': 'UTBHLN',
  '2305': 'UTBSBM',
  '2306': 'UTBEHM',
  '2413': 'UTBWHD',
  '2414': 'UTBABT',
  '2415': 'UTBENN',
  '2416': 'UTBYKM',
  '2417': 'UTBSWM',
  '2418': 'UTBMAG',
};

// 9 med foto per klass (36 av 40 elever — 1 elev per klass saknar foto)
const SAMPLE_PORTRAITS: Record<string, string> = {
  // NA24A (9 med foto; UTBHAN saknar foto)
  UTBAHG: portraitAstrid,
  UTBLNM: portraitLucas,
  UTBMLT: portraitMaja,
  UTBNBM: portraitNoah,
  UTBESG: portraitElla,
  UTBFSG: portraitFilip,
  UTBLAN: portraitLinnea,
  UTBOKN: portraitOliver,
  UTBNEN: portraitNora,
  // TE24B (9 med foto; UTBIPN saknar foto)
  UTBAAR: portraitAmira,
  UTBESB: portraitElias,
  UTBOFG: portraitOscar,
  UTBKAN: portraitKlara,
  UTBLEM: portraitLiam,
  UTBALT: portraitAlva,
  UTBVMG: portraitVincent,
  UTBSLN: portraitStella,
  UTBTNN: portraitTheo,
  // SA23A (9 med foto; UTBLHN saknar foto)
  UTBFHN: portraitFatima,
  UTBVWN: portraitViktor,
  UTBFEM: portraitFreja,
  UTBHLN: portraitHugo,
  UTBSBM: portraitSelma,
  UTBEHM: portraitEmil,
  UTBAJN: portraitAlice,
  UTBGON: portraitGustav,
  UTBMBG: portraitMolly,
  // EK24A (9 med foto; UTBKMN saknar foto)
  UTBWHD: portraitWilma,
  UTBABT: portraitAdam,
  UTBENN: portraitEbba,
  UTBYKM: portraitYoussef,
  UTBSWM: portraitSigne,
  UTBMAG: portraitMelvin,
  UTBVSN: portraitVera,
  UTBADN: portraitAxel,
  UTBSGN: portraitSaga,
};

async function urlToJpegDataUrl(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Kunde inte läsa bild'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return undefined;
  }
}

function createSampleSignatureDataUrl(name: string, seedOffset = 0): string {
  const canvas = document.createElement('canvas');
  canvas.width = 520;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(28, 136);
  ctx.lineTo(492, 136);
  ctx.stroke();

  ctx.strokeStyle = '#1B365D';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(58 + (seedOffset % 5) * 4, 112);
  ctx.bezierCurveTo(92, 54 + (seedOffset % 4) * 5, 132, 58, 152, 108);
  ctx.bezierCurveTo(170, 132, 198, 70, 236, 94 - (seedOffset % 3) * 3);
  ctx.bezierCurveTo(272, 112, 298, 68, 348, 102);
  ctx.bezierCurveTo(378, 118, 412, 82 + (seedOffset % 4) * 4, 446, 96);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Digitalt kvitterad av ${name} · Malmö Neptunigymnasium`, 28, 160);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export async function buildSampleStudents(): Promise<Student[]> {
  const now = new Date().toISOString();
  const daysAgo = (days: number) => new Date(Date.now() - 86400000 * days).toISOString();

  const portraitEntries = await Promise.all(
    Object.entries(SAMPLE_PORTRAITS).map(
      async ([id, url]) => [id, await urlToJpegDataUrl(url)] as const
    )
  );
  const photoMap = new Map<string, string | undefined>(portraitEntries);

  const photoMeta = (id: string, days: number) => {
    const dataUrl = photoMap.get(id);
    if (!dataUrl) return {};
    return {
      photoDataUrl: dataUrl,
      photoFilename: `${id}.jpg`,
      photoUpdatedAt: daysAgo(days),
    };
  };

  return [
    // =========================================================================
    // KLASS NA24A (Naturvetenskapsprogrammet — 10 elever: 9 med foto, 1 utan)
    // =========================================================================
    {
      id: 'UTBAHG',
      firstName: 'Astrid',
      lastName: 'Holmberg',
      className: 'NA24A',
      email: 'astrid.holmberg@neptunigymnasium.se',
      personalCode: '080314',
      validUntil: '2027-06-15',
      ...photoMeta('UTBAHG', 5),
      cardPrintedAt: daysAgo(4),
      lockerNumber: 'A-101',
      lockerPin: '4829',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Astrid Holmberg', 0),
      receiptSignedAt: daysAgo(4),
      receiptNote: 'Utdelat vid terminsstart',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(4),
    },
    {
      id: 'UTBLNM',
      firstName: 'Lucas',
      lastName: 'Nyström',
      className: 'NA24A',
      email: 'lucas.nystrom@neptunigymnasium.se',
      personalCode: '080729',
      validUntil: '2027-06-15',
      ...photoMeta('UTBLNM', 5),
      cardPrintedAt: daysAgo(4),
      lockerNumber: 'A-102',
      lockerPin: '7193',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
    },
    {
      id: 'UTBMLT',
      firstName: 'Maja',
      lastName: 'Lindqvist',
      className: 'NA24A',
      email: 'maja.lindqvist@neptunigymnasium.se',
      personalCode: '081104',
      validUntil: '2027-06-15',
      ...photoMeta('UTBMLT', 3),
      cardPrintedAt: daysAgo(3),
      lockerNumber: 'A-103',
      lockerPin: '2954',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Maja Lindqvist', 1),
      receiptSignedAt: daysAgo(3),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
    },
    {
      id: 'UTBNBM',
      firstName: 'Noah',
      lastName: 'Bergström',
      className: 'NA24A',
      email: 'noah.bergstrom@neptunigymnasium.se',
      personalCode: '080519',
      validUntil: '2027-06-15',
      ...photoMeta('UTBNBM', 2),
      lockerNumber: 'A-104',
      lockerPin: '6408',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(5),
      updatedAt: now,
    },
    {
      id: 'UTBESG',
      firstName: 'Ella',
      lastName: 'Sandberg',
      className: 'NA24A',
      email: 'ella.sandberg@neptunigymnasium.se',
      personalCode: '080902',
      validUntil: '2027-06-15',
      ...photoMeta('UTBESG', 2),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(5),
      updatedAt: now,
    },
    {
      id: 'UTBFSG',
      firstName: 'Filip',
      lastName: 'Sjöberg',
      className: 'NA24A',
      email: 'filip.sjoberg@neptunigymnasium.se',
      personalCode: '080217',
      validUntil: '2027-06-15',
      ...photoMeta('UTBFSG', 2),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBLAN',
      firstName: 'Linnea',
      lastName: 'Andersson',
      className: 'NA24A',
      email: 'linnea.andersson@neptunigymnasium.se',
      personalCode: '080611',
      validUntil: '2027-06-15',
      ...photoMeta('UTBLAN', 2),
      cardPrintedAt: daysAgo(2),
      lockerNumber: 'A-105',
      lockerPin: '5318',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Linnea Andersson', 2),
      receiptSignedAt: daysAgo(2),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      id: 'UTBOKN',
      firstName: 'Oliver',
      lastName: 'Karlsson',
      className: 'NA24A',
      email: 'oliver.karlsson@neptunigymnasium.se',
      personalCode: '080823',
      validUntil: '2027-06-15',
      ...photoMeta('UTBOKN', 1),
      lockerNumber: 'A-106',
      lockerPin: '9041',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: 'UTBNEN',
      firstName: 'Nora',
      lastName: 'Eriksson',
      className: 'NA24A',
      email: 'nora.eriksson@neptunigymnasium.se',
      personalCode: '080416',
      validUntil: '2027-06-15',
      ...photoMeta('UTBNEN', 1),
      lockerNumber: 'A-107',
      lockerPin: '3275',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBHAN',
      firstName: 'Henrik',
      lastName: 'Axelsson',
      className: 'NA24A',
      email: 'henrik.axelsson@neptunigymnasium.se',
      personalCode: '081009',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },

    // =========================================================================
    // KLASS TE24B (Teknikprogrammet — 10 elever: 9 med foto, 1 utan)
    // =========================================================================
    {
      id: 'UTBAAR',
      firstName: 'Amira',
      lastName: 'Al-Mansoor',
      className: 'TE24B',
      email: 'amira.almansoor@neptunigymnasium.se',
      personalCode: '080118',
      validUntil: '2027-06-15',
      ...photoMeta('UTBAAR', 4),
      cardPrintedAt: daysAgo(3),
      lockerNumber: 'B-201',
      lockerPin: '3604',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Amira Al-Mansoor', 3),
      receiptSignedAt: daysAgo(3),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
    },
    {
      id: 'UTBESB',
      firstName: 'Elias',
      lastName: 'Söderberg',
      className: 'TE24B',
      email: 'elias.soderberg@neptunigymnasium.se',
      personalCode: '081105',
      validUntil: '2027-06-15',
      ...photoMeta('UTBESB', 4),
      lockerNumber: 'B-202',
      lockerPin: '8521',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
    {
      id: 'UTBOFG',
      firstName: 'Oscar',
      lastName: 'Forsberg',
      className: 'TE24B',
      email: 'oscar.forsberg@neptunigymnasium.se',
      personalCode: '080427',
      validUntil: '2027-06-15',
      ...photoMeta('UTBOFG', 2),
      cardPrintedAt: daysAgo(2),
      lockerNumber: 'B-203',
      lockerPin: '5170',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Oscar Forsberg', 4),
      receiptSignedAt: daysAgo(2),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
    },
    {
      id: 'UTBKAN',
      firstName: 'Klara',
      lastName: 'Åkerman',
      className: 'TE24B',
      email: 'klara.akerman@neptunigymnasium.se',
      personalCode: '080816',
      validUntil: '2027-06-15',
      ...photoMeta('UTBKAN', 2),
      lockerNumber: 'B-204',
      lockerPin: '9342',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Klara Åkerman', 5),
      receiptSignedAt: daysAgo(1),
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: 'UTBLEM',
      firstName: 'Liam',
      lastName: 'Engström',
      className: 'TE24B',
      email: 'liam.engstrom@neptunigymnasium.se',
      personalCode: '081211',
      validUntil: '2027-06-15',
      ...photoMeta('UTBLEM', 1),
      lockerNumber: 'B-205',
      lockerPin: '1486',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: 'UTBALT',
      firstName: 'Alva',
      lastName: 'Lundqvist',
      className: 'TE24B',
      email: 'alva.lundqvist@neptunigymnasium.se',
      personalCode: '080603',
      validUntil: '2027-06-15',
      ...photoMeta('UTBALT', 1),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBVMG',
      firstName: 'Vincent',
      lastName: 'Malmberg',
      className: 'TE24B',
      email: 'vincent.malmberg@neptunigymnasium.se',
      personalCode: '080329',
      validUntil: '2027-06-15',
      ...photoMeta('UTBVMG', 2),
      cardPrintedAt: daysAgo(1),
      lockerNumber: 'B-206',
      lockerPin: '6720',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Vincent Malmberg', 6),
      receiptSignedAt: daysAgo(2),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      id: 'UTBSLN',
      firstName: 'Stella',
      lastName: 'Larsson',
      className: 'TE24B',
      email: 'stella.larsson@neptunigymnasium.se',
      personalCode: '080914',
      validUntil: '2027-06-15',
      ...photoMeta('UTBSLN', 1),
      lockerNumber: 'B-207',
      lockerPin: '4185',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: 'UTBTNN',
      firstName: 'Theo',
      lastName: 'Nilsson',
      className: 'TE24B',
      email: 'theo.nilsson@neptunigymnasium.se',
      personalCode: '080507',
      validUntil: '2027-06-15',
      ...photoMeta('UTBTNN', 1),
      lockerNumber: 'B-208',
      lockerPin: '2869',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBIPN',
      firstName: 'Isabella',
      lastName: 'Persson',
      className: 'TE24B',
      email: 'isabella.persson@neptunigymnasium.se',
      personalCode: '081124',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },

    // =========================================================================
    // KLASS SA23A (Samhällsvetenskapsprogrammet — 10 elever: 9 med foto, 1 utan)
    // =========================================================================
    {
      id: 'UTBFHN',
      firstName: 'Fatima',
      lastName: 'Hassan',
      className: 'SA23A',
      email: 'fatima.hassan@neptunigymnasium.se',
      personalCode: '070623',
      validUntil: '2027-06-15',
      ...photoMeta('UTBFHN', 7),
      cardPrintedAt: daysAgo(6),
      lockerNumber: 'C-301',
      lockerPin: '6073',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Fatima Hassan', 7),
      receiptSignedAt: daysAgo(6),
      receiptNote: 'Förlängt från åk 1',
      createdAt: daysAgo(8),
      updatedAt: daysAgo(6),
    },
    {
      id: 'UTBVWN',
      firstName: 'Viktor',
      lastName: 'Wallin',
      className: 'SA23A',
      email: 'viktor.wallin@neptunigymnasium.se',
      personalCode: '070209',
      validUntil: '2027-06-15',
      ...photoMeta('UTBVWN', 7),
      cardPrintedAt: daysAgo(6),
      lockerNumber: 'C-302',
      lockerPin: '2841',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Viktor Wallin', 8),
      receiptSignedAt: daysAgo(5),
      createdAt: daysAgo(8),
      updatedAt: daysAgo(5),
    },
    {
      id: 'UTBFEM',
      firstName: 'Freja',
      lastName: 'Ekström',
      className: 'SA23A',
      email: 'freja.ekstrom@neptunigymnasium.se',
      personalCode: '070521',
      validUntil: '2027-06-15',
      ...photoMeta('UTBFEM', 2),
      lockerNumber: 'C-303',
      lockerPin: '1947',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
    {
      id: 'UTBHLN',
      firstName: 'Hugo',
      lastName: 'Lindgren',
      className: 'SA23A',
      email: 'hugo.lindgren@neptunigymnasium.se',
      personalCode: '070812',
      validUntil: '2027-06-15',
      ...photoMeta('UTBHLN', 2),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
    {
      id: 'UTBSBM',
      firstName: 'Selma',
      lastName: 'Boström',
      className: 'SA23A',
      email: 'selma.bostrom@neptunigymnasium.se',
      personalCode: '071030',
      validUntil: '2027-06-15',
      ...photoMeta('UTBSBM', 1),
      lockerNumber: 'C-304',
      lockerPin: '7752',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
    {
      id: 'UTBEHM',
      firstName: 'Emil',
      lastName: 'Holm',
      className: 'SA23A',
      email: 'emil.holm@neptunigymnasium.se',
      personalCode: '070319',
      validUntil: '2027-06-15',
      ...photoMeta('UTBEHM', 1),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(7),
      updatedAt: now,
    },
    {
      id: 'UTBAJN',
      firstName: 'Alice',
      lastName: 'Johansson',
      className: 'SA23A',
      email: 'alice.johansson@neptunigymnasium.se',
      personalCode: '070704',
      validUntil: '2027-06-15',
      ...photoMeta('UTBAJN', 3),
      cardPrintedAt: daysAgo(3),
      lockerNumber: 'C-305',
      lockerPin: '4930',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Alice Johansson', 9),
      receiptSignedAt: daysAgo(3),
      createdAt: daysAgo(7),
      updatedAt: daysAgo(3),
    },
    {
      id: 'UTBGON',
      firstName: 'Gustav',
      lastName: 'Olsson',
      className: 'SA23A',
      email: 'gustav.olsson@neptunigymnasium.se',
      personalCode: '070918',
      validUntil: '2027-06-15',
      ...photoMeta('UTBGON', 2),
      lockerNumber: 'C-306',
      lockerPin: '8162',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: now,
    },
    {
      id: 'UTBMBG',
      firstName: 'Molly',
      lastName: 'Blomberg',
      className: 'SA23A',
      email: 'molly.blomberg@neptunigymnasium.se',
      personalCode: '070412',
      validUntil: '2027-06-15',
      ...photoMeta('UTBMBG', 1),
      lockerNumber: 'C-307',
      lockerPin: '3504',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: now,
    },
    {
      id: 'UTBLHN',
      firstName: 'Leo',
      lastName: 'Håkansson',
      className: 'SA23A',
      email: 'leo.hakansson@neptunigymnasium.se',
      personalCode: '071127',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(5),
      updatedAt: now,
    },

    // =========================================================================
    // KLASS EK24A (Ekonomiprogrammet — 10 elever: 9 med foto, 1 utan)
    // =========================================================================
    {
      id: 'UTBWHD',
      firstName: 'Wilma',
      lastName: 'Hedlund',
      className: 'EK24A',
      email: 'wilma.hedlund@neptunigymnasium.se',
      personalCode: '080409',
      validUntil: '2027-06-15',
      ...photoMeta('UTBWHD', 3),
      cardPrintedAt: daysAgo(2),
      lockerNumber: 'D-401',
      lockerPin: '4021',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Wilma Hedlund', 10),
      receiptSignedAt: daysAgo(2),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(2),
    },
    {
      id: 'UTBABT',
      firstName: 'Adam',
      lastName: 'Blomqvist',
      className: 'EK24A',
      email: 'adam.blomqvist@neptunigymnasium.se',
      personalCode: '081022',
      validUntil: '2027-06-15',
      ...photoMeta('UTBABT', 3),
      lockerNumber: 'D-402',
      lockerPin: '8834',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: 'UTBENN',
      firstName: 'Ebba',
      lastName: 'Norén',
      className: 'EK24A',
      email: 'ebba.noren@neptunigymnasium.se',
      personalCode: '080715',
      validUntil: '2027-06-15',
      ...photoMeta('UTBENN', 2),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBYKM',
      firstName: 'Youssef',
      lastName: 'Karim',
      className: 'EK24A',
      email: 'youssef.karim@neptunigymnasium.se',
      personalCode: '080128',
      validUntil: '2027-06-15',
      ...photoMeta('UTBYKM', 2),
      lockerNumber: 'D-403',
      lockerPin: '5519',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(3),
      updatedAt: now,
    },
    {
      id: 'UTBSWM',
      firstName: 'Signe',
      lastName: 'Wikström',
      className: 'EK24A',
      email: 'signe.wikstrom@neptunigymnasium.se',
      personalCode: '080511',
      validUntil: '2027-06-15',
      ...photoMeta('UTBSWM', 1),
      cardPrintedAt: daysAgo(1),
      lockerNumber: 'D-404',
      lockerPin: '2190',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Signe Wikström', 11),
      receiptSignedAt: daysAgo(1),
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'UTBMAG',
      firstName: 'Melvin',
      lastName: 'Åberg',
      className: 'EK24A',
      email: 'melvin.aberg@neptunigymnasium.se',
      personalCode: '080905',
      validUntil: '2027-06-15',
      ...photoMeta('UTBMAG', 1),
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
    {
      id: 'UTBVSN',
      firstName: 'Vera',
      lastName: 'Svensson',
      className: 'EK24A',
      email: 'vera.svensson@neptunigymnasium.se',
      personalCode: '080219',
      validUntil: '2027-06-15',
      ...photoMeta('UTBVSN', 1),
      cardPrintedAt: daysAgo(1),
      lockerNumber: 'D-405',
      lockerPin: '7341',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Vera Svensson', 12),
      receiptSignedAt: daysAgo(1),
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    },
    {
      id: 'UTBADN',
      firstName: 'Axel',
      lastName: 'Danielsson',
      className: 'EK24A',
      email: 'axel.danielsson@neptunigymnasium.se',
      personalCode: '080630',
      validUntil: '2027-06-15',
      ...photoMeta('UTBADN', 1),
      lockerNumber: 'D-406',
      lockerPin: '1695',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
    {
      id: 'UTBSGN',
      firstName: 'Saga',
      lastName: 'Gustafsson',
      className: 'EK24A',
      email: 'saga.gustafsson@neptunigymnasium.se',
      personalCode: '080808',
      validUntil: '2027-06-15',
      ...photoMeta('UTBSGN', 1),
      lockerNumber: 'D-407',
      lockerPin: '9428',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
    {
      id: 'UTBKMN',
      firstName: 'Kasper',
      lastName: 'Mattsson',
      className: 'EK24A',
      email: 'kasper.mattsson@neptunigymnasium.se',
      personalCode: '081202',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(2),
      updatedAt: now,
    },
  ];
}
