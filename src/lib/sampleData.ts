import { Student } from '../types';

const SAMPLE_PORTRAITS: Record<string, string> = {
  '2401': '/src/assets/images/student_portrait_astrid_1796382820080.jpg',
  '2402': '/src/assets/images/student_portrait_lucas_1796382819577.jpg',
  '2403': '/src/assets/images/student_portrait_maja_1796383538271.jpg',
  '2406': '/src/assets/images/student_portrait_amira_1796382819373.jpg',
  '2407': '/src/assets/images/student_portrait_elias_1796382822743.jpg',
  '2408': '/src/assets/images/student_portrait_oscar_1796383539881.jpg',
  '2301': '/src/assets/images/student_portrait_fatima_1796383539329.jpg',
  '2302': '/src/assets/images/student_portrait_viktor_1796383540145.jpg',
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
  ctx.moveTo(58 + seedOffset * 4, 112);
  ctx.bezierCurveTo(92, 54 + seedOffset * 5, 132, 58, 152, 108);
  ctx.bezierCurveTo(170, 132, 198, 70, 236, 94 - seedOffset * 3);
  ctx.bezierCurveTo(272, 112, 298, 68, 348, 102);
  ctx.bezierCurveTo(378, 118, 412, 82 + seedOffset * 4, 446, 96);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Digitalt kvitterad av ${name} · Neptunigymnasium`, 28, 160);
  return canvas.toDataURL('image/jpeg', 0.9);
}

export async function buildSampleStudents(): Promise<Student[]> {
  const now = new Date().toISOString();
  const daysAgo = (days: number) => new Date(Date.now() - 86400000 * days).toISOString();

  const portraitEntries = await Promise.all(
    Object.entries(SAMPLE_PORTRAITS).map(async ([id, url]) => [id, await urlToJpegDataUrl(url)] as const)
  );
  const photoMap = new Map<string, string | undefined>(portraitEntries);

  return [
    // === KLASS NA24A (Naturvetenskapsprogrammet, åk 1) ===
    {
      id: '2401',
      firstName: 'Astrid',
      lastName: 'Holmberg',
      className: 'NA24A',
      email: 'astrid.holmberg@neptunigymnasium.se',
      personalCode: '080314',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2401'),
      photoFilename: '2401.jpg',
      photoUpdatedAt: daysAgo(5),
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
      id: '2402',
      firstName: 'Lucas',
      lastName: 'Nyström',
      className: 'NA24A',
      email: 'lucas.nystrom@neptunigymnasium.se',
      personalCode: '080729',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2402'),
      photoFilename: '2402.jpg',
      photoUpdatedAt: daysAgo(5),
      cardPrintedAt: daysAgo(4),
      lockerNumber: 'A-102',
      lockerPin: '7193',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
    },
    {
      id: '2403',
      firstName: 'Maja',
      lastName: 'Lindqvist',
      className: 'NA24A',
      email: 'maja.lindqvist@neptunigymnasium.se',
      personalCode: '081104',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2403'),
      photoFilename: '2403.jpg',
      photoUpdatedAt: daysAgo(3),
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
      id: '2404',
      firstName: 'Noah',
      lastName: 'Bergström',
      className: 'NA24A',
      email: 'noah.bergstrom@neptunigymnasium.se',
      personalCode: '080519',
      validUntil: '2027-06-15',
      lockerNumber: 'A-104',
      lockerPin: '6408',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(5),
      updatedAt: now,
    },
    {
      id: '2405',
      firstName: 'Ella',
      lastName: 'Sandberg',
      className: 'NA24A',
      email: 'ella.sandberg@neptunigymnasium.se',
      personalCode: '080902',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(5),
      updatedAt: now,
    },

    // === KLASS TE24B (Teknikprogrammet, åk 1) ===
    {
      id: '2406',
      firstName: 'Amira',
      lastName: 'Al-Mansoor',
      className: 'TE24B',
      email: 'amira.almansoor@neptunigymnasium.se',
      personalCode: '080118',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2406'),
      photoFilename: '2406.jpg',
      photoUpdatedAt: daysAgo(4),
      cardPrintedAt: daysAgo(3),
      lockerNumber: 'B-201',
      lockerPin: '3604',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Amira Al-Mansoor', 2),
      receiptSignedAt: daysAgo(3),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
    },
    {
      id: '2407',
      firstName: 'Elias',
      lastName: 'Söderberg',
      className: 'TE24B',
      email: 'elias.soderberg@neptunigymnasium.se',
      personalCode: '081105',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2407'),
      photoFilename: '2407.jpg',
      photoUpdatedAt: daysAgo(4),
      lockerNumber: 'B-202',
      lockerPin: '8521',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(6),
      updatedAt: daysAgo(1),
    },
    {
      id: '2408',
      firstName: 'Oscar',
      lastName: 'Forsberg',
      className: 'TE24B',
      email: 'oscar.forsberg@neptunigymnasium.se',
      personalCode: '080427',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2408'),
      photoFilename: '2408.jpg',
      photoUpdatedAt: daysAgo(2),
      cardPrintedAt: daysAgo(2),
      lockerNumber: 'B-203',
      lockerPin: '5170',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Oscar Forsberg', 3),
      receiptSignedAt: daysAgo(2),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(2),
    },
    {
      id: '2409',
      firstName: 'Klara',
      lastName: 'Åkerman',
      className: 'TE24B',
      email: 'klara.akerman@neptunigymnasium.se',
      personalCode: '080816',
      validUntil: '2027-06-15',
      lockerNumber: 'B-204',
      lockerPin: '9342',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },
    {
      id: '2410',
      firstName: 'Liam',
      lastName: 'Engström',
      className: 'TE24B',
      email: 'liam.engstrom@neptunigymnasium.se',
      personalCode: '081211',
      validUntil: '2027-06-15',
      lockerNumber: 'B-205',
      lockerPin: '1486',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(4),
      updatedAt: now,
    },

    // === KLASS SA23A (Samhällsvetenskapsprogrammet, åk 2) ===
    {
      id: '2301',
      firstName: 'Fatima',
      lastName: 'Hassan',
      className: 'SA23A',
      email: 'fatima.hassan@neptunigymnasium.se',
      personalCode: '070623',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2301'),
      photoFilename: '2301.jpg',
      photoUpdatedAt: daysAgo(7),
      cardPrintedAt: daysAgo(6),
      lockerNumber: 'C-301',
      lockerPin: '6073',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Fatima Hassan', 4),
      receiptSignedAt: daysAgo(6),
      receiptNote: 'Förlängt från åk 1',
      createdAt: daysAgo(8),
      updatedAt: daysAgo(6),
    },
    {
      id: '2302',
      firstName: 'Viktor',
      lastName: 'Wallin',
      className: 'SA23A',
      email: 'viktor.wallin@neptunigymnasium.se',
      personalCode: '070209',
      validUntil: '2027-06-15',
      photoDataUrl: photoMap.get('2302'),
      photoFilename: '2302.jpg',
      photoUpdatedAt: daysAgo(7),
      cardPrintedAt: daysAgo(6),
      lockerNumber: 'C-302',
      lockerPin: '2841',
      receiptStatus: 'kvitterad',
      receiptMethod: 'signatur',
      receiptImageDataUrl: createSampleSignatureDataUrl('Viktor Wallin', 5),
      receiptSignedAt: daysAgo(5),
      createdAt: daysAgo(8),
      updatedAt: daysAgo(5),
    },
    {
      id: '2303',
      firstName: 'Freja',
      lastName: 'Ekström',
      className: 'SA23A',
      email: 'freja.ekstrom@neptunigymnasium.se',
      personalCode: '070521',
      validUntil: '2027-06-15',
      lockerNumber: 'C-303',
      lockerPin: '1947',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
    {
      id: '2304',
      firstName: 'Hugo',
      lastName: 'Lindgren',
      className: 'SA23A',
      email: 'hugo.lindgren@neptunigymnasium.se',
      personalCode: '070812',
      validUntil: '2027-06-15',
      lockerNumber: '',
      lockerPin: '',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
    {
      id: '2305',
      firstName: 'Selma',
      lastName: 'Boström',
      className: 'SA23A',
      email: 'selma.bostrom@neptunigymnasium.se',
      personalCode: '071030',
      validUntil: '2027-06-15',
      lockerNumber: 'C-304',
      lockerPin: '7752',
      receiptStatus: 'ej_kvitterad',
      createdAt: daysAgo(8),
      updatedAt: now,
    },
  ];
}
