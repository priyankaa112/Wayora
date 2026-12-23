const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const p = new PrismaClient();

const data = JSON.parse(fs.readFileSync('prisma/local-trips.json', 'utf8'));
const trip = data['trip-1795499667685-7o7hc'];

async function run() {
  try {
    // Upsert the Trip row
    await p.trip.upsert({
      where: { id: trip.id },
      create: {
        id: trip.id,
        title: trip.title,
        origin: trip.origin,
        destination: trip.destination,
        destinationCountry: trip.destinationCountry || 'India',
        startDate: trip.startDate,
        endDate: trip.endDate,
        durationDays: trip.durationDays,
        travelersCount: trip.travelersCount,
        travelerType: trip.travelerType,
        totalBudget: trip.totalBudget,
        currency: trip.currency,
        budgetTier: trip.budgetTier,
        pace: trip.pace,
        interests: JSON.stringify(trip.interests),
      },
      update: {
        title: trip.title,
        destinationCountry: 'India',
      },
    });
    console.log('Trip row upserted.');

    // Clear old children
    await p.activity.deleteMany({ where: { dayPlan: { tripId: trip.id } } });
    await p.dayPlan.deleteMany({ where: { tripId: trip.id } });
    await p.accommodationOption.deleteMany({ where: { tripId: trip.id } });
    console.log('Old children cleared.');

    // Insert accommodations
    for (const acc of trip.accommodations) {
      await p.accommodationOption.create({
        data: {
          id: acc.id,
          tripId: trip.id,
          name: acc.name,
          type: acc.type,
          pricePerNight: acc.pricePerNight,
          totalCost: acc.totalCost,
          rating: acc.rating,
          lat: acc.lat || null,
          lng: acc.lng || null,
          address: acc.address || null,
          providerSource: acc.providerSource,
          providerName: acc.providerName || null,
        },
      });
    }
    console.log(`Inserted ${trip.accommodations.length} accommodations.`);

    // Insert day plans + activities
    for (const dp of trip.dayPlans) {
      const created = await p.dayPlan.create({
        data: {
          id: dp.id,
          tripId: trip.id,
          dayNumber: dp.dayNumber,
          date: dp.date,
          title: dp.title,
          theme: dp.theme || null,
          notes: dp.notes || null,
        },
      });
      for (const act of dp.activities) {
        await p.activity.create({
          data: {
            id: act.id,
            dayPlanId: created.id,
            timeSlot: act.timeSlot,
            title: act.title,
            description: act.description,
            category: act.category,
            cost: act.cost,
            durationMinutes: act.durationMinutes,
            address: act.address || null,
            providerSource: act.providerSource,
            providerName: act.providerName || null,
          },
        });
      }
    }
    console.log(`Inserted ${trip.dayPlans.length} day plans with activities.`);
    console.log('All done!');
  } catch (e) {
    console.error('Error:', e.message || e);
  } finally {
    await p.$disconnect();
  }
}

run();
