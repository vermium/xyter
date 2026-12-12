import os from "os";
import pino from "pino";

const pinoLevels: Record<string, pino.Level> = {
  fatal: "fatal",
  error: "error",
  warn: "warn",
  info: "info",
  debug: "debug",
  trace: "trace",
  silly: "trace",
  verbose: "debug",
  http: "info",
};

const resolveLevel = (level: string): pino.Level => pinoLevels[level] ?? "info";

const logger = pino({
  level: resolveLevel(process.env.XYTER_LOG_LEVEL || "info"),
  messageKey: "message",
  timestamp: pino.stdTimeFunctions.isoTime,
  // Pino's default level is a number. Loki can use a string level as a label.
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  base: {
    service: "xyter",
    pid: process.pid,
    hostname: os.hostname(),
  },
  serializers: {
    err(error: unknown) {
      if (error instanceof Error) return pino.stdSerializers.err(error);
      return { message: String(error) };
    },
  },
});

type TimerDone = {
  message: string;
  level?: string;
  error?: unknown;
} & Record<string, unknown>;

const write: Record<
  pino.Level,
  (fields: Record<string, unknown>, message: string) => void
> = {
  fatal: (fields, message) => logger.fatal(fields, message),
  error: (fields, message) => logger.error(fields, message),
  warn: (fields, message) => logger.warn(fields, message),
  info: (fields, message) => logger.info(fields, message),
  debug: (fields, message) => logger.debug(fields, message),
  trace: (fields, message) => logger.trace(fields, message),
};

function startTimer() {
  const started = process.hrtime.bigint();

  return {
    done({ message, level = "info", error, ...fields }: TimerDone) {
      const durationMs = Math.round(
        Number(process.hrtime.bigint() - started) / 1_000_000,
      );

      write[resolveLevel(level)](
        {
          ...fields,
          durationMs,
          ...(error === undefined ? {} : { err: error }),
        },
        message,
      );
    },
  };
}

export default Object.assign(logger, { startTimer });
