import { LoggerService } from '@nestjs/common';
import chalk from 'chalk';
import { WinstonModule } from 'nest-winston';
import winston from 'winston';

/**
 * `TransformableInfo`'s fields beyond `level`/`message` (logform's own `message: unknown`
 * included) are typed `unknown` — winston allows arbitrary metadata there. In practice this
 * application only ever sets them to strings (`winston.format.label`/`timestamp`, and Nest's
 * `LoggerService` message argument), so this keeps that output byte-identical while giving a
 * readable result instead of "[object Object]" for the type the field declares but this app
 * never actually produces.
 */
const toLogString = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return JSON.stringify(value);
};

export const logger = (): LoggerService => {
  return WinstonModule.createLogger({
    level: 'info',
    format: winston.format.combine(winston.format.splat(), winston.format.simple()),
    transports: [
      new winston.transports.File({
        filename: process.env.LOGGER_ERROR_LOG_PATH,
        level: 'error',
        maxsize: 5242880,
        maxFiles: 5,
        format: winston.format.combine(
          winston.format.timestamp({
            format: 'DD/MM/YYYY HH:mm:ss',
          }),
          winston.format.label({ label: 'LOG' }),
          winston.format.simple(),
          winston.format.printf(({ level: _level, message, label, timestamp, context }) => {
            return `${toLogString(timestamp)}   ${toLogString(label)} [${toLogString(context)}] ${toLogString(message)}`;
          }),
        ),
      }),
      new winston.transports.File({
        filename: process.env.LOGGER_CONSOLE_LOG_PATH,
        maxsize: 5242880,
        maxFiles: 5,
        format: winston.format.combine(
          winston.format.timestamp({
            format: 'DD/MM/YYYY HH:mm:ss',
          }),
          winston.format.label({ label: 'LOG' }),
          winston.format.simple(),
          winston.format.printf(({ level: _level, message, label, timestamp, context }) => {
            return `${toLogString(timestamp)}   ${toLogString(label)} [${toLogString(context)}] ${toLogString(message)}`;
          }),
        ),
      }),
      new winston.transports.Console({
        level: 'info',
        format: winston.format.combine(
          winston.format.colorize({
            all: true,
          }),
          winston.format.timestamp({
            format: 'DD/MM/YYYY HH:mm:ss',
          }),
          winston.format.label({ label: 'LOG' }),
          winston.format.simple(),
          winston.format.printf(({ level: _level, message, label, timestamp, context }) => {
            return chalk`${toLogString(timestamp)}   {keyword('green') ${toLogString(label)}} {keyword('yellow') [${toLogString(context)}]} ${toLogString(message)}`;
          }),
        ),
      }),
    ],
  });
};
