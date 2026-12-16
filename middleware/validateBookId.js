function validateBookId(req, res,next) {
  const { id } = req.params;
  const idAsNum = Number(id);

  if (!Number.isInteger(idAsNum) || idAsNum <= 0) {
    return res.status(400).json({
      message: "Invalid book ID",
    });
  }
  req.bookId = idAsNum;
  next()
}
module.exports = validateBookId;
