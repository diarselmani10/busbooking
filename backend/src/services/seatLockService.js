import prisma from "../../db.js";
import {
  MAX_SEATS_PER_BOOKING,
  MAX_SEATS_PER_TRIP,
  countUserSeats,
} from "./bookingService.js";

// How long a seat stays held without being booked.
export const LOCK_TTL_MS = 5 * 60 * 1000;

// Enough for a full group on an outbound and a return trip. Without it one
// account could hold seats on every bus at once.
export const MAX_HELD_SEATS = MAX_SEATS_PER_BOOKING * 2;

const isPositiveInt = (n) => Number.isInteger(n) && n > 0;

/** Seats currently held (not expired) on a trip. */
export async function getLockedSeats(tripId) {
  const locks = await prisma.seatLock.findMany({
    where: { tripId, expiresAt: { gt: new Date() } },
    select: { seatNumber: true },
  });
  return locks.map((l) => l.seatNumber);
}

/**
 * Try to hold a seat for a user. Returns true if the lock was taken.
 * The unique (tripId, seatNumber) index makes this safe across concurrent
 * requests and across multiple backend instances.
 */
export async function lockSeat({ tripId, seat, userId, socketId }) {
  if (!isPositiveInt(tripId) || !isPositiveInt(seat) || !userId) return false;

  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    select: { date: true, bus: { select: { totalSeats: true } } },
  });
  if (!trip || seat > trip.bus.totalSeats) return false;
  if (trip.date <= new Date()) return false; // already departed

  const booked = await prisma.bookedSeat.findUnique({
    where: { tripId_seatNumber: { tripId, seatNumber: seat } },
  });
  if (booked) return false;

  try {
    return await prisma.$transaction(async (tx) => {
      // Serialize lock attempts per user so concurrent requests can't all pass
      // the cap checks below before any of them is saved.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${userId}::int)`;

      const now = new Date();

      // Already holding this seat (e.g. from a socket that dropped when the
      // server restarted)? Move the hold to this socket and extend it.
      const existing = await tx.seatLock.findUnique({
        where: { tripId_seatNumber: { tripId, seatNumber: seat } },
      });
      if (existing && existing.expiresAt > now) {
        if (existing.userId !== userId) return false;
        await tx.seatLock.update({
          where: { id: existing.id },
          data: {
            socketId,
            expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
          },
        });
        return true;
      }

      const held = await tx.seatLock.findMany({
        where: { userId, expiresAt: { gt: now } },
        select: { tripId: true },
      });
      if (held.length >= MAX_HELD_SEATS) return false;
      const onThisTrip = held.filter((lock) => lock.tripId === tripId);
      const booked = await countUserSeats(tx, { tripId, userId });
      if (onThisTrip.length + booked >= MAX_SEATS_PER_TRIP) return false;

      // An expired hold on this seat no longer counts.
      await tx.seatLock.deleteMany({
        where: { tripId, seatNumber: seat, expiresAt: { lte: now } },
      });
      await tx.seatLock.create({
        data: {
          tripId,
          seatNumber: seat,
          userId,
          socketId,
          expiresAt: new Date(now.getTime() + LOCK_TTL_MS),
        },
      });
      return true;
    });
  } catch (err) {
    if (err.code === "P2002") return false; // someone else holds it
    throw err;
  }
}

/** Whether a user's holds and bookings on a trip have reached the limit. */
export async function isAtTripLimit({ tripId, userId }) {
  if (!isPositiveInt(tripId)) return false;
  const [held, booked] = await Promise.all([
    prisma.seatLock.count({
      where: { tripId, userId, expiresAt: { gt: new Date() } },
    }),
    countUserSeats(prisma, { tripId, userId }),
  ]);
  return held + booked >= MAX_SEATS_PER_TRIP;
}

/** Release a seat, but only if this socket holds it. */
export async function unlockSeat({ tripId, seat, socketId }) {
  if (!isPositiveInt(tripId) || !isPositiveInt(seat)) return false;
  const { count } = await prisma.seatLock.deleteMany({
    where: { tripId, seatNumber: seat, socketId },
  });
  return count > 0;
}

/** Release every seat held by a socket (on disconnect). */
export async function releaseSocketLocks(socketId) {
  return deleteAndReturn({ socketId });
}

/** Remove expired holds so other clients can be told the seats are free. */
export async function sweepExpiredLocks() {
  return deleteAndReturn({ expiresAt: { lte: new Date() } });
}

async function deleteAndReturn(where) {
  const locks = await prisma.seatLock.findMany({
    where,
    select: { id: true, tripId: true, seatNumber: true },
  });
  if (locks.length === 0) return [];
  await prisma.seatLock.deleteMany({
    where: { id: { in: locks.map((l) => l.id) } },
  });
  return locks.map(({ tripId, seatNumber }) => ({ tripId, seatNumber }));
}
