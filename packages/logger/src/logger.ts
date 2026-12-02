import pino from 'pino';
import pinoHttp from 'pino-http';

import { getStore } from '@app/context';

import * as config from './config';

export const logger = pino({
  level: config.logger.level,
  // Emit "level":"info" instead of "level":30 so Loki/Grafana detect the level.
  ...(config.logger.format === 'json' && {
    formatters: {
      level: (label) => ({ level: label }),
    },
  }),
  ...(config.logger.format === 'pretty' && {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    },
  }),
  mixin: () => {
    const store = getStore();

    return {
      requestId: store?.requestId,
    };
  },
});

export const httpLogger = pinoHttp({
  logger,
  autoLogging: config.logger.requestLogging.enabled,
  genReqId: (req, res) => {
    const requestIdHeader =
      req.headers['x-request-id'] || res.getHeader('x-request-id');

    if (requestIdHeader) return requestIdHeader;

    return crypto.randomUUID();
  },
  customLogLevel: (req, res) => {
    if (400 <= res.statusCode && res.statusCode < 500) {
      return 'warn';
    } else if (500 <= res.statusCode) {
      return 'error';
    }

    return 'info';
  },
});
