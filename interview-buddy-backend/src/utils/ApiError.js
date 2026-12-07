// Typed error carrying an HTTP status code. Services/controllers throw these;
// the central error middleware reads statusCode to shape the response.

export class ApiError extends Error {
  /**
   * @param {number} statusCode - HTTP status to return (e.g. 400, 401, 404).
   * @param {string} message - Human-readable, client-safe message.
   */
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "ApiError";
  }
}
