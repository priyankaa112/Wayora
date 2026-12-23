const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
p.trip.findUnique({ where: { id: 'trip-1795499667685-7o7hc' }, select: { id: true } })
  .then(r => {
    console.log('Trip exists in DB:', !!r);
    return p.$disconnect();
  })
  .catch(e => { console.error(e); return p.$disconnect(); });
