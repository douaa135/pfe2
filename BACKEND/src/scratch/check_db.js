const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  try {
    const statuts = await prisma.statut.findMany({ where: { code_statut: 'SOUMIS' } });
    const priorites = await prisma.priorite.findMany({ where: { code_priorite: 'P0' } });
    const types = await prisma.typeRfc.findMany();
    const cis = await prisma.configurationItem.findMany({ where: { nom_ci: { contains: 'solv', mode: 'insensitive' } } });

    console.log('--- STATUTS SOUMIS ---');
    console.log(JSON.stringify(statuts, null, 2));
    console.log('--- PRIORITES P0 ---');
    console.log(JSON.stringify(priorites, null, 2));
    console.log('--- TYPES RFC ---');
    console.log(JSON.stringify(types, null, 2));
    console.log('--- CIs SOLV ---');
    console.log(JSON.stringify(cis, null, 2));

  } catch (err) {
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

check();
