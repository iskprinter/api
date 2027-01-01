import HttpError from '#src/errors/HttpError.js'

export default class ServiceUnavailableError extends HttpError {
  static readonly STATUS_CODE = 503;

  constructor (message: string) {
    super(ServiceUnavailableError.STATUS_CODE, message || 'Service Unavailable')
  }
}
