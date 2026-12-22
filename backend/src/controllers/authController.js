import bcrypt from "bcryptjs";
import prisma from "../../db.js";
import crypto from "crypto";
import {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} from "../../utils/token.js";
import {
  setRefreshCookie,
  clearRefreshCookie,
} from "../../utils/refreshCookie.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;
const MAX_NAME = 80;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after this

// Two tabs can send the same refresh token at the same moment. Reuse this
// soon after rotation is treated as that, not as theft.
const REUSE_GRACE_MS = 30 * 1000;

// Compared against when an account doesn't exist, so a login takes the same
// time either way and doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString("hex"), 10);

const isText = (v) => typeof v === "string" && v.trim() !== "";

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role || "USER",
});

const startSession = async (res, user) => {
  const familyId = crypto.randomBytes(16).toString("hex");
  const token = generateAccessToken(user);
  setRefreshCookie(res, await generateRefreshToken(user, familyId));
  return token;
};

export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body ?? {};

    if (!isText(username) || !isText(email) || !isText(password)) {
      return res.status(400).json({ error: "All fields are required" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ error: "The password must contain at least 8 characters" });
    }
    if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
      return res.status(400).json({ error: "The password is too long" });
    }
    const name = username.trim();
    if (name.length > MAX_NAME) {
      return res.status(400).json({ error: "The username is too long" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > MAX_EMAIL || !EMAIL.test(normalizedEmail)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return res.status(400).json({ error: "Email already exists" });
    }

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
      },
    });

    const token = await startSession(res, user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    if (!isText(email) || !isText(password)) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Accounts created before emails were lowercased keep their exact form.
    const normalizedEmail = email.trim().toLowerCase();
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user && normalizedEmail !== email) {
      user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    }

    const isMatch = await bcrypt.compare(password, user?.password || DUMMY_HASH);
    if (!user?.password || !isMatch) {
      return res.status(400).json({ error: "Invalid credentials" });
    }

    const token = await startSession(res, user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  const reject = () =>
    res.status(401).json({ error: "Invalid or expired refresh token" });

  try {
    const presented = req.cookies?.refreshToken;
    if (typeof presented !== "string" || !presented) {
      return res.status(401).json({ error: "No refresh token provided" });
    }

    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(presented) },
      include: { user: true },
    });
    if (!stored || stored.expiresAt < new Date()) return reject();

    // Rotate in one step, so a token can only ever be exchanged once even if
    // two requests arrive together.
    const { count } = await prisma.refreshToken.updateMany({
      where: { id: stored.id, revoked: false },
      data: { revoked: true },
    });

    if (count === 0) {
      // Already used. Unless it was only just rotated, someone is replaying
      // an old token: end every session that came from the same login.
      const successor = await prisma.refreshToken.findFirst({
        where: { familyId: stored.familyId, id: { gt: stored.id } },
        orderBy: { id: "asc" },
      });
      const justRotated =
        !successor ||
        Date.now() - successor.createdAt.getTime() < REUSE_GRACE_MS;
      if (!justRotated) {
        await prisma.refreshToken.updateMany({
          where: { familyId: stored.familyId, revoked: false },
          data: { revoked: true },
        });
      }
      return reject();
    }

    const token = generateAccessToken(stored.user);
    setRefreshCookie(
      res,
      await generateRefreshToken(stored.user, stored.familyId),
    );
    res.status(200).json({ token, user: publicUser(stored.user) });
  } catch (error) {
    next(error);
  }
};

/** End the session on the server, so the refresh cookie stops working. */
export const logout = async (req, res, next) => {
  try {
    const presented = req.cookies?.refreshToken;
    if (typeof presented === "string" && presented) {
      const stored = await prisma.refreshToken.findUnique({
        where: { tokenHash: hashToken(presented) },
      });
      if (stored) {
        await prisma.refreshToken.updateMany({
          where: { familyId: stored.familyId },
          data: { revoked: true },
        });
      }
    }
    clearRefreshCookie(res);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
};
