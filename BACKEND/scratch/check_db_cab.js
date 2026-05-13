const prisma = require('../src/services/prisma.service');

async function check() {
  try {
    const cabs = await prisma.cab.findMany({
      include: {
        reunions: {
          include: {
            rfcReunions: { include: { rfc: true } }
          }
        }
      }
    });
    console.log('CABS_COUNT:', cabs.length);
    cabs.forEach(c => {
      console.log(`CAB: ${c.nom_cab} (${c.id_cab}) - ${c.reunions.length} meetings`);
      c.reunions.forEach(r => {
        console.log(`  Meeting: ${r.date_reunion} - ${r.rfcReunions.length} RFCs`);
      });
    });
    
    const rfcs = await prisma.rfc.findMany();
    console.log('TOTAL_RFCS:', rfcs.length);
  } catch (err) {
    console.error('ERROR:', err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
