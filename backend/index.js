import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import cookieParser from "cookie-parser";
import session from "express-session";
import { errorHandler } from "./src/middlewares/errorHandler.js";

import bookingRoutes from "./src/routes/bookingRoutes.js";
import busRoutes from "./src/routes/busRoutes.js";
import tripRoutes from "./src/routes/tripRoutes.js";
import authRoutes from "./src/routes/authRoutes.js";
import jwt from "jsonwebtoken";
import { setIO } from "./src/realtime/io.js";
import {
  getLockedSeats,
  isAtTripLimit,
  lockSeat,
  unlockSeat,
  releaseSocketLocks,
  sweepExpiredLocks,
} from "./src/services/seatLockService.js";
import agentRoutes from "./src/routes/agentRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  "https://busbooking-omega.vercel.app",
  "https://busbooking-git-main-diar-selmanis-projects.vercel.app",
];
app.set("trust proxy", 1);
app.disable("x-powered-by");

// Security headers. This is a JSON/redirect API consumed cross-origin by the
// frontend, so allow cross-origin resource reads (CORS still governs who can
// read responses) and skip the HTML-oriented CSP.
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        const error = new Error("Not allowed by CORS");
        error.status = 403;
        callback(error);
      }
    },
    credentials: true,
  }),
);

app.use(express.json());
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    },
  }),
);

app.use("/api/bookings", bookingRoutes);
app.use("/api/buses", busRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/agent", agentRoutes);

const server = http.createServer(app);
app.get("/health", (req, res) => res.status(200).send("OK"));
const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
  maxHttpBufferSize: 10 * 1024, // events only carry a trip and a seat number
});

setIO(io);

// Seat holds live in the database (see seatLockService). The database is the
// source of truth; these handlers just relay changes to the trip's room.
const isPositiveInt = (n) => Number.isInteger(n) && n > 0;

// Anyone may connect to watch seat updates, but only logged-in users
// can lock seats. The client sends its access token in the handshake.
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      });
      socket.data.userId = decoded.userId;
    } catch {
      // Invalid/expired token: treat as anonymous viewer.
    }
  }
  next();
});

// A person picking seats sends a few events a second at most. Each event can
// cost several database queries, so drop connections that flood.
const MAX_EVENTS = 60;
const EVENT_WINDOW_MS = 10 * 1000;

const limitEvents = (socket) => {
  let count = 0;
  let windowStart = Date.now();
  socket.use((_event, next) => {
    const now = Date.now();
    if (now - windowStart > EVENT_WINDOW_MS) {
      windowStart = now;
      count = 0;
    }
    count += 1;
    if (count > MAX_EVENTS) return socket.disconnect(true);
    next();
  });
};

const safe = (handler) => async (payload) => {
  try {
    await handler(payload ?? {});
  } catch (err) {
    console.error("Socket handler error:", err.message);
  }
};

const emitUnlocked = (locks) => {
  for (const { tripId, seatNumber } of locks) {
    io.to(`trip-${tripId}`).emit("seat-unlocked", { seat: seatNumber });
  }
};

io.on("connection", (socket) => {
  limitEvents(socket);

  socket.on(
    "join-trip",
    safe(async (tripId) => {
      if (!isPositiveInt(tripId)) return;
      socket.join(`trip-${tripId}`);
      socket.emit("sync-locked-seats", await getLockedSeats(tripId));
    }),
  );

  socket.on(
    "lock-seat",
    safe(async ({ tripId, seat }) => {
      // Tell the client when a hold is refused so it can update its seat map.
      // "login": the socket has no valid user (e.g. it reconnected with an
      // expired token); "unavailable": the seat is taken, held or invalid;
      // "limit": the user has all the seats one account may have on this trip.
      if (!socket.data.userId) {
        socket.emit("seat-lock-rejected", { tripId, seat, reason: "login" });
        return;
      }
      const { userId } = socket.data;
      const ok = await lockSeat({
        tripId,
        seat,
        userId,
        socketId: socket.id,
      });
      if (ok) io.to(`trip-${tripId}`).emit("seat-locked", { seat });
      else
        socket.emit("seat-lock-rejected", {
          tripId,
          seat,
          reason: (await isAtTripLimit({ tripId, userId }))
            ? "limit"
            : "unavailable",
        });
    }),
  );

  socket.on(
    "unlock-seat",
    safe(async ({ tripId, seat }) => {
      // Only the socket that locked a seat may unlock it.
      if (await unlockSeat({ tripId, seat, socketId: socket.id })) {
        io.to(`trip-${tripId}`).emit("seat-unlocked", { seat });
      }
    }),
  );

  socket.on(
    "disconnect",
    safe(async () => emitUnlocked(await releaseSocketLocks(socket.id))),
  );
});

// Free holds that ran out without a booking.
const sweepTimer = setInterval(
  safe(async () => emitUnlocked(await sweepExpiredLocks())),
  30 * 1000,
);
sweepTimer.unref();

app.use(errorHandler);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
