// The language model decides *what* to book, but it can be wrong or be talked
// into things, so it never decides *whether* to book. That rule lives here:
// a booking only goes through if the same trip and seats were proposed in an
// earlier message and the user's newest message clearly says yes.

const PROPOSAL_TTL_MS = 15 * 60 * 1000;
const MAX_REPLY_LENGTH = 120;

const YES =
  /^(yes|yeah|yep|yup|ok|okay|sure|confirm|confirmed|proceed|go ahead|book it|please do|do it|po|prano|pranoj|konfirmo|konfirmoj|vazhdo|në rregull|ne rregull|rezervo)(?![\p{L}\p{N}])/iu;
const NO =
  /(?<![\p{L}\p{N}])(no|not|don'?t|dont|cancel|stop|wait|never|jo|mos|nuk|anulo|ndal|prit)(?![\p{L}\p{N}])/iu;

/** True only for a short, unambiguous yes. Questions and "not" never count. */
export const isClearYes = (text) => {
  if (typeof text !== "string") return false;
  const reply = text.trim().replace(/[’`]/g, "'");
  return (
    reply.length <= MAX_REPLY_LENGTH &&
    !reply.includes("?") &&
    YES.test(reply) &&
    !NO.test(reply)
  );
};

const proposals = new Map(); // userId -> { key, tripId, seats, requestId, expiresAt }

const keyFor = (tripId, seats) =>
  `${tripId}:${[...seats].sort((a, b) => a - b).join(",")}`;

/** Remember what the user is being asked to confirm. */
export const propose = ({ userId, requestId, tripId, seats }) => {
  const now = Date.now();
  for (const [id, p] of proposals) if (p.expiresAt <= now) proposals.delete(id);
  proposals.set(userId, {
    key: keyFor(tripId, seats),
    tripId,
    seats,
    requestId,
    expiresAt: now + PROPOSAL_TTL_MS,
  });
};

/** The booking this user has been asked to confirm, if any. */
export const pendingProposal = (userId) => {
  const p = proposals.get(userId);
  return p && p.expiresAt > Date.now()
    ? { tripId: p.tripId, seats: p.seats }
    : null;
};

/**
 * Use up the user's proposal if it matches and they said yes. It must come
 * from an earlier request, otherwise the model could propose and confirm
 * within a single message the user never saw.
 */
export const confirmProposal = ({
  userId,
  requestId,
  tripId,
  seats,
  lastUserMessage,
}) => {
  const p = proposals.get(userId);
  if (
    !p ||
    p.expiresAt <= Date.now() ||
    p.requestId === requestId ||
    p.key !== keyFor(tripId, seats) ||
    !isClearYes(lastUserMessage)
  ) {
    return false;
  }
  proposals.delete(userId);
  return true;
};
