import prisma from "../../db.js";

export const MAX_SEATS_PER_BOOKING = 6;

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

export async function bookTripCore({ tripId, seats, userId }) {
  tripId = Number(tripId);
  if (!Number.isInteger(tripId) || tripId <= 0) {
    throw badRequest("Invalid tripId");
  }

  if (
    !Array.isArray(seats) ||
    seats.length === 0 ||
    seats.length > MAX_SEATS_PER_BOOKING
  ) {
    throw badRequest(
      `You must book between 1 and ${MAX_SEATS_PER_BOOKING} seats`,
    );
  }

  const requestedSeats = seats.map(Number);
  if (new Set(requestedSeats).size !== requestedSeats.length) {
    throw badRequest("Duplicate seat numbers");
  }

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: { bus: true },
  });

  if (!trip) {
    const error = new Error("Trip not found");
    error.status = 404;
    throw error;
  }

  if (trip.date && trip.date <= new Date()) {
    throw badRequest("This trip has already departed");
  }

  const totalSeats = trip.bus?.totalSeats;
  const invalid = requestedSeats.filter(
    (s) => !Number.isInteger(s) || s < 1 || (totalSeats && s > totalSeats),
  );
  if (invalid.length) {
    throw badRequest(`Invalid seat number(s): ${invalid.join(", ")}`);
  }

  const { booking, allBookedSeats } = await prisma.$transaction(async (tx) => {
    // Seats another user is currently holding can't be booked from under them.
    const heldByOthers = await tx.seatLock.findMany({
      where: {
        tripId,
        seatNumber: { in: requestedSeats },
        userId: { not: userId },
        expiresAt: { gt: new Date() },
      },
      select: { seatNumber: true },
    });
    if (heldByOthers.length) {
      const error = new Error(
        `Seat(s) ${heldByOthers.map((s) => s.seatNumber).join(", ")} are being held by another user`,
      );
      error.status = 409;
      throw error;
    }

    const newBooking = await tx.booking.create({
      data: {
        tripId,
        userId,
        status: "CONFIRMED",
      },
    });

    await tx.bookedSeat.createMany({
      data: requestedSeats.map((seatNumber) => ({
        tripId,
        seatNumber,
        bookingId: newBooking.id,
      })),
    });

    // The seats are booked now, so any holds on them (ours or expired) go.
    await tx.seatLock.deleteMany({
      where: { tripId, seatNumber: { in: requestedSeats } },
    });

    const all = await tx.bookedSeat.findMany({
      where: { tripId },
      select: { seatNumber: true },
    });

    return {
      booking: newBooking,
      allBookedSeats: all.map((s) => s.seatNumber),
    };
  });

  return {
    booking,
    allBookedSeats,
    requestedSeats,
  };
}
