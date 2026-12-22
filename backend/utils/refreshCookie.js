const cookieOptions = () => {
  const production = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: production,
    // Frontend and API are on different sites in production, which needs
    // "none"; browsers reject "none" without `secure`, so use "lax" locally.
    sameSite: production ? "none" : "lax",
    path: "/",
  };
};

export const setRefreshCookie = (res, token) =>
  res.cookie("refreshToken", token, {
    ...cookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

export const clearRefreshCookie = (res) =>
  res.clearCookie("refreshToken", cookieOptions());
