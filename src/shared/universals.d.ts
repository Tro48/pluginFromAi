/**
 * @description Declare event types for listening with listenTS() and dispatching with dispatchTS()
 *
 * События генерируются на стороне ExtendScript (script.jsx) через dispatchTS,
 * слушаются на стороне UI (React) через listenTS.
 */
export type EventTS = {
  myCustomEvent: {
    oneValue: string;
    anotherValue: number;
  };
  /** Прогресс генерации тиража. Шлётся на каждой итерации цикла внутри Illustrator. */
  generationProgress: {
    current: number;
    total: number;
    percent: number;
  };
  /** Структурированная ошибка генерации (заменяет alert() в ExtendScript). */
  generationError: {
    message: string;
    line?: number;
    row?: number;
  };
  /** Успешное завершение генерации всех страниц. */
  generationComplete: {
    count: number;
    pages: string[];
  };
};
