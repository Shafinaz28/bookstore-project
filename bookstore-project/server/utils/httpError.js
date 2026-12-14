// Throw new HttpError(404, "Book not found") from any route; the error handler in app.js sends it.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = HttpError;
