import prisma from "../../db.js";

export async function searchTripsCore({ from, to, date }) {
  const where = {};
  if (from) where.from = from;
  if (to) where.to = to;

  if (date) {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    where.date = { gte: startOfDay, lte: endOfDay };
  }

  if (Object.keys(where).length === 0) {
    throw new Error("At least one search parameter is required");
  }

  const trips = await prisma.trip.findMany({
    where,
    orderBy: { date: "asc" },
    include: {
      bus: { select: { busNumber: true, totalSeats: true } },
      _count: { select: { bookedSeats: true } },
    },
  });

  // Flatten for clients: bus number, capacity and how many seats are left.
  return trips.map(({ bus, _count, ...trip }) => ({
    ...trip,
    busNumber: bus?.busNumber,
    totalSeats: bus?.totalSeats,
    seatsLeft:
      bus && _count ? Math.max(bus.totalSeats - _count.bookedSeats, 0) : undefined,
  }));
}

export async function getTripByIdCore(tripId) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      bus: { select: { totalSeats: true } },
      bookedSeats: { select: { seatNumber: true } },
    },
  });

  if (!trip) {
    const error = new Error("Trip not found");
    error.status = 404;
    throw error;
  }

  return {
    id: trip.id,
    from: trip.from,
    to: trip.to,
    date: trip.date,
    price: trip.price,
    totalSeats: trip.bus.totalSeats,
    // so the model can also tell if a seat is already taken
    bookedSeats: trip.bookedSeats.map((s) => s.seatNumber),
  };
}
