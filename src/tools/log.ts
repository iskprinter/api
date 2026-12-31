import { pino } from 'pino';

export const redactionConfig = {
  redact: {
    paths: [
      'req.headers.authorization',
    ],
    censor: '[REDACTED]',
  },
}

export default pino({
  ...redactionConfig
});
