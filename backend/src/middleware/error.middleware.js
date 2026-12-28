export class HttpError extends Error {
  constructor(status, message, code, expose = status < 500) {
    super(message);
    this.status = status;
    this.code = code;
    this.expose = expose;
  }
}

export function errorMiddleware(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) {
    console.error(`[API] Request failed with status ${status}${error.code ? ` (${error.code})` : ''}.`);
  }

  const body = {
    success: false,
    error: error.expose ? error.message : 'The request could not be completed. Please try again.',
  };
  if (error.code) body.code = error.code;

  return response.status(status).json(body);
}
