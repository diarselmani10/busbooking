export const errorHandler = (err, req, res, next) => {
  console.error(err.message);

  if (err.code === "P2002") {
    return res.status(409).json({ error: "Duplicate entry" });
  }

  if (err.code === "P2025") {
    return res.status(404).json({ error: "Record not found" });
  }

  if (err.code === "P2003") {
    return res
      .status(400)
      .json({ error: "Invalid reference — related record does not exist" });
  }

  // Only errors we raised on purpose carry a 4xx status. Anything else may
  // describe the code or the database, so it stays in the server log.
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json({
    error: status < 500 && err.message ? err.message : "Something went wrong",
  });
};
