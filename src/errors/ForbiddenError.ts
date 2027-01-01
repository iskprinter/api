import HttpError from '#src/errors/HttpError.js'

export default class ForbiddenError extends HttpError {
  static readonly STATUS_CODE = 403;

  constructor (message?: string) {
    super(ForbiddenError.STATUS_CODE, message || 'Forbidden')
  }
}
