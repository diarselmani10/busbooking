import { searchTripsCore } from "../services/tripService.js";

import prisma from "../../db.js";
export const getAllTrips = async (req, res, next) => {
  try {
    const trips = await prisma.trip.findMany();
    res.status(200).json(trips);
  } catch (error) {
    next(error);
  }
};
export const createTrip = async (req, res, next) => {
  try {
    const { from, to, date, busId, price } = req.body;
    if (!from || !to || !date || !busId || !price) {
      return res.status(400).json({ error: "All fields are required" });
    }
    const trip = await prisma.trip.create({
      data: {
        from,
        to,
        date: new Date(date),
        busId: parseInt(busId),
        price: parseFloat(price),
      },
    });

    res.status(201).json(trip);
  } catch (error) {
    next(error);
  }
};

export const searchTrips = async (req, res, next) => {
  try {
    const { from, to, date } = req.query;
    // A repeated parameter (?from=a&from=b) arrives as an array.
    if ([from, to, date].some((v) => v !== undefined && typeof v !== "string")) {
      return res.status(400).json({ error: "Invalid search parameters" });
    }
    if (date && Number.isNaN(Date.parse(date))) {
      return res.status(400).json({ error: "Invalid date" });
    }
    if (!from && !to && !date) {
      return res
        .status(400)
        .json({ error: "At least one search parameter is required" });
    }
    const trips = await searchTripsCore({ from, to, date });
    if (trips.length === 0) {
      return res.status(404).json({ error: "No trips found" });
    }
    res.status(200).json(trips);
  } catch (error) {
    next(error);
  }
};
export const getTripById = async (req, res, next) => {
  try {
    const tripId = Number(req.params.id);
    if (!Number.isInteger(tripId) || tripId <= 0 || tripId > 2147483647) {
      return res.status(400).json({ error: "Invalid trip ID" });
    }

    const trip = await prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        bus: true,
        // Public endpoint: which seats are taken, never who booked them.
        bookedSeats: { select: { seatNumber: true } },
      },
    });

    if (!trip) {
      return res.status(404).json({ error: "Trip not found" });
    }

    res.status(200).json({
      ...trip,
      bookedSeats: trip.bookedSeats.map((s) => s.seatNumber),
    });
  } catch (error) {
    next(error);
  }
};
