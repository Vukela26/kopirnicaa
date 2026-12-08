/*
 * ============================================================
 *  CENOVNIK — jedino mesto gde se menjaju cene.
 *  Iz ovog fajla se automatski pune i tabela "Cene usluga"
 *  i kalkulator. Cene su u dinarima (RSD), sa PDV-om.
 *
 *  Kako menjati:
 *   - promenite broj u "cena"
 *   - "od: true" prikazuje cenu kao "od 4.500 din"
 *   - novu stavku dodajte kopiranjem postojećeg reda
 *
 *  NAPOMENA: trenutne vrednosti su ORIJENTACIONE (procena),
 *  zamenite ih stvarnim cenama radnje pre objave.
 * ============================================================
 */
window.CENE = {
  azurirano: 'decembar 2026.',

  // Štampa i fotokopiranje: cena po jednoj strani (stranici)
  stampa: {
    formati: {
      A4: { cb: 10, kolor: 40 },
      A3: { cb: 20, kolor: 80 }
    },
    // količinski popust na ukupan broj strana jedne stavke
    popusti: [
      { od: 100, procenat: 10 },
      { od: 300, procenat: 20 }
    ]
  },

  kategorije: [
    {
      id: 'stampa',
      naziv: 'Kopiranje i štampa',
      ikona: 'printer',
      // A4/A3 cene štampe se uzimaju iz "stampa.formati" iznad
      stavke: [
        { id: 'sken', naziv: 'Skeniranje (PDF na mejl)', cena: 30, jedinica: 'strana' }
      ],
      napomena: 'Količinski popust: 100+ strana −10%, 300+ strana −20%.'
    },
    {
      id: 'koricenje',
      naziv: 'Koričenje',
      ikona: 'book',
      stavke: [
        { id: 'spirala-s', naziv: 'Spiralno koričenje (do 100 listova)', cena: 150,  jedinica: 'kom' },
        { id: 'spirala-l', naziv: 'Spiralno koričenje (do 250 listova)', cena: 250,  jedinica: 'kom' },
        { id: 'termo',     naziv: 'Termo koričenje',                      cena: 250,  jedinica: 'kom' },
        { id: 'tvrdo',     naziv: 'Tvrdo koričenje (diplomski, master)',  cena: 1200, jedinica: 'kom' }
      ],
      dodaci: [
        { id: 'zlatotisak', naziv: 'Zlatotisak naslova na koricama', cena: 300, samoZa: ['tvrdo'] }
      ]
    },
    {
      id: 'kljucevi',
      naziv: 'Ključevi',
      ikona: 'key',
      stavke: [
        { id: 'obican',     naziv: 'Običan ključ (cilindar, katanac)',     cena: 250,  jedinica: 'kom' },
        { id: 'sigurnosni', naziv: 'Sigurnosni / Elzet ključ',             cena: 800,  jedinica: 'kom' },
        { id: 'kasa',       naziv: 'Ključ za kasu',                        cena: 1500, jedinica: 'kom' },
        { id: 'auto',       naziv: 'Auto-ključ bez čipa',                  cena: 1000, jedinica: 'kom' },
        { id: 'auto-cip',   naziv: 'Auto-ključ sa čipom (kodiranje)',      cena: 4500, jedinica: 'kom', od: true },
        { id: 'kuciste',    naziv: 'Zamena kućišta auto-ključa',           cena: 1500, jedinica: 'kom', od: true },
        { id: 'baterija',   naziv: 'Zamena baterije u auto-ključu',        cena: 300,  jedinica: 'kom' }
      ]
    },
    {
      id: 'pecati',
      naziv: 'Pečati',
      ikona: 'stamp',
      stavke: [
        { id: 'samoboj-p', naziv: 'Samoboj pravougaoni (do 38×14 mm)', cena: 1800, jedinica: 'kom' },
        { id: 'samoboj-o', naziv: 'Samoboj okrugli (Ø 40 mm)',         cena: 2500, jedinica: 'kom' },
        { id: 'drveni',    naziv: 'Pečat sa drvenom drškom',           cena: 1500, jedinica: 'kom' },
        { id: 'guma',      naziv: 'Zamenska guma za pečat',            cena: 900,  jedinica: 'kom' }
      ],
      dodaci: [
        { id: 'hitno', naziv: 'Hitna izrada (isti dan)', cena: 500 }
      ]
    },
    {
      id: 'graviranje',
      naziv: 'Graviranje',
      ikona: 'laser',
      stavke: [
        { id: 'plocica',  naziv: 'Pločica za vrata / sanduče',       cena: 800,  jedinica: 'kom' },
        { id: 'tabla-a5', naziv: 'Natpisna tabla A5 (aluminijum)',   cena: 2500, jedinica: 'kom' },
        { id: 'tabla-a4', naziv: 'Natpisna tabla A4 (aluminijum)',   cena: 3500, jedinica: 'kom' },
        { id: 'pehar',    naziv: 'Graviranje pehara / medalje',      cena: 300,  jedinica: 'kom' },
        { id: 'zig',      naziv: 'Žig u metalu / alat za kožu',      cena: 4000, jedinica: 'kom', od: true }
      ]
    }
  ],

  // Brzi izbori u kalkulatoru
  brziIzbor: [
    { naziv: 'Diplomski rad', stavke: [
      { tip: 'stampa', format: 'A4', boja: 'cb', strana: 80, primeraka: 3 },
      { kategorija: 'koricenje', stavka: 'tvrdo', kolicina: 3, dodaci: ['zlatotisak'] }
    ]},
    { naziv: '300 strana + spirala', stavke: [
      { tip: 'stampa', format: 'A4', boja: 'cb', strana: 300, primeraka: 1 },
      { kategorija: 'koricenje', stavka: 'spirala-l', kolicina: 1 }
    ]},
    { naziv: '2 rezervna ključa', stavke: [
      { kategorija: 'kljucevi', stavka: 'obican', kolicina: 2 }
    ]},
    { naziv: 'Pečat za firmu', stavke: [
      { kategorija: 'pecati', stavka: 'samoboj-p', kolicina: 1 }
    ]}
  ]
};
