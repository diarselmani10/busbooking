import * as client from "openid-client";
import { getConfig } from "../../auth/oidc.js";
import prisma from "../../db.js";
import crypto from "crypto";
import {
  generateAccessToken,
  generateRefreshToken,
} from "../../utils/token.js";
import { setRefreshCookie } from "../../utils/refreshCookie.js";

const CLIENT_STATE = /^[A-Za-z0-9-]{16,64}$/;

const fail = (res) =>
  res.redirect(`${process.env.FRONTEND_URL}/login?error=oauth_failed`);

export const googleRedirect = async (req, res) => {
  const config = await getConfig();

  const code_verifier = client.randomPKCECodeVerifier();
  const code_challenge = await client.calculatePKCECodeChallenge(code_verifier);
  const state = client.randomState();
  const nonce = client.randomNonce();

  // A value the browser tab made up before leaving. It is handed back at the
  // end so the frontend only accepts a login that it started itself.
  const clientState = CLIENT_STATE.test(req.query.client_state)
    ? req.query.client_state
    : undefined;

  req.session.oauth = { code_verifier, state, nonce, clientState };

  const redirectTo = client.buildAuthorizationUrl(config, {
    redirect_uri: process.env.GOOGLE_CALLBACK_URL,
    scope: "openid email profile",
    code_challenge,
    code_challenge_method: "S256",
    state,
    nonce,
  });

  res.redirect(redirectTo.href);
};

/** Find or create the account for a verified Google identity. */
export const userForGoogle = async (claims) => {
  const linked = await prisma.user.findUnique({
    where: { googleId: claims.sub },
  });
  if (linked) return linked;

  const email = claims.email.toLowerCase();
  const existing =
    (await prisma.user.findUnique({ where: { email } })) ??
    (await prisma.user.findUnique({ where: { email: claims.email } }));

  if (!existing) {
    return prisma.user.create({
      data: {
        name: claims.name || email.split("@")[0],
        email,
        googleId: claims.sub,
      },
    });
  }

  // This email already belongs to a different Google account.
  if (existing.googleId) return null;

  // Sign-up doesn't verify emails, so whoever set this account's password may
  // not own the address. Google has now proved who does: drop the old
  // password and sessions before handing the account over.
  const [user] = await prisma.$transaction([
    prisma.user.update({
      where: { id: existing.id },
      data: { googleId: claims.sub, password: null },
    }),
    prisma.refreshToken.updateMany({
      where: { userId: existing.id },
      data: { revoked: true },
    }),
  ]);
  return user;
};

export const googleCallback = async (req, res) => {
  // Single use, and required: without it this browser never started a login.
  const oauth = req.session.oauth;
  delete req.session.oauth;
  if (!oauth) return fail(res);

  try {
    const config = await getConfig();
    const currentUrl = new URL(
      req.originalUrl,
      process.env.GOOGLE_CALLBACK_URL,
    );

    const tokens = await client.authorizationCodeGrant(config, currentUrl, {
      pkceCodeVerifier: oauth.code_verifier,
      expectedState: oauth.state,
      expectedNonce: oauth.nonce,
    });

    const claims = tokens.claims();
    if (!claims?.sub || !claims.email || claims.email_verified !== true) {
      return fail(res);
    }

    const user = await userForGoogle(claims);
    if (!user) return fail(res);

    const familyId = crypto.randomBytes(16).toString("hex");
    setRefreshCookie(res, await generateRefreshToken(user, familyId));

    // In the fragment, not the query string: browsers never send it to a
    // server, so the token stays out of access logs and Referer headers.
    const fragment = new URLSearchParams({ token: generateAccessToken(user) });
    if (oauth.clientState) fragment.set("state", oauth.clientState);
    res.redirect(`${process.env.FRONTEND_URL}/auth/success#${fragment}`);
  } catch (error) {
    console.error("Google login failed:", error.message);
    fail(res);
  }
};
