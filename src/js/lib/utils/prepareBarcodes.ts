import { toSVG } from "bwip-js";
import type { GenerateCode } from "./genCode";

/**
 * Подготовка штрихкодов/QR для placement в Illustrator.
 *
 * Раньше genCode.ts генерировал SVG только для предпросмотра в UI (dangerouslySetInnerHTML),
 * но эти штрихкоды НИКАК не попадали в документ — в drawData() отсутствовала логика placement.
 *
 * Теперь bwip-js рендерит штрихкод как SVG-файл (вектор) в temp-папку на стороне Node
 * (через require('fs') в CEP Node-context). ExtendScript затем размещает каждый файл
 * через doc.placedItems.add() — векторное качество, типографская точность.
 *
 * SVG выбран вместо EPS: bwip-js физически не умеет генерировать EPS (только toSVG / toBuffer),
 * а Illustrator нативно размещает SVG через placedItems, что даёт векторное качество.
 *
 * Для тиражей с повторяющимися значениями — файлы кэшируются по значению штрихкода
 * (один SVG на уникальное значение), что устраняет дублирование ресурсов.
 */
export type PreparedBarcodeFile = {
    /** Имя VDP-колонки, в которую размещается штрихкод. */
    columnName: string;
    /** Значение (для кэширования). */
    value: string;
    /** Путь к .svg файлу в temp-папке. */
    filePath: string;
};

export type BarcodeSettings = Pick<
    GenerateCode,
    "type" | "rotate" | "includetext" | "backgroundcolor" | "color" | "fontSize" | "transparent"
>;

/**
 * Рендерит один штрихкод в SVG-строку.
 * Для типа "number" штрихкод не нужен (прямая подстановка текста) — возвращает null.
 */
const renderBarcodeSVG = (
    value: string,
    settings: BarcodeSettings
): string | null => {
    const { type, rotate, includetext, backgroundcolor, color, fontSize, transparent } = settings;

    // "number" — это не штрихкод, а обычный текст. Placement не требуется.
    if (type === "number") return null;

    return toSVG({
        bcid: type,
        text: value,
        rotate,
        includetext,
        textsize: fontSize,
        textxalign: "center",
        backgroundcolor: transparent ? undefined : backgroundcolor,
        paddingwidth: 5,
        paddingheight: 5,
        barcolor: color,
        textcolor: color,
        width: 100,
        height: 50,
    });
};

/**
 * Подготавливает SVG-файлы штрихкодов для всех строк указанной колонки.
 *
 * @param columnName имя VDP-колонки, к которой привязан штрихкод
 * @param values массив значений штрихкода (по строкам датасета)
 * @param settings настройки рендера штрихкода
 * @param tempFolderPath temp-папка для SVG-файлов
 * @returns массив подготовленных файлов (по одному на уникальное значение — кэш)
 */
export const prepareBarcodeFiles = (
    columnName: string,
    values: string[],
    settings: BarcodeSettings,
    tempFolderPath: string
): PreparedBarcodeFile[] => {
    const fs = window.require("fs");
    const path = window.require("path");

    // Тип "number" — placement не требуется, текст подставляется напрямую в TextFrame.
    if (settings.type === "number") return [];

    const result: PreparedBarcodeFile[] = [];
    // Кэш: значение → путь к файлу. Один SVG на уникальное значение (де-дупликация).
    const cache = new Map<string, string>();

    values.forEach((value, index) => {
        if (!value) return;

        // Уже рендерили это значение — переиспользуем файл.
        const cached = cache.get(value);
        if (cached) {
            result.push({ columnName, value, filePath: cached });
            return;
        }

        const svg = renderBarcodeSVG(value, settings);
        if (!svg) return;

        const fileName = `${columnName}_${index}_${sanitizeFileName(value)}.svg`;
        const filePath = path.join(tempFolderPath, fileName).replace(/\\/g, "/");
        try {
            fs.writeFileSync(filePath, svg, "utf8");
            cache.set(value, filePath);
            result.push({ columnName, value, filePath });
        } catch (e) {
            console.error(`Ошибка записи штрихкода ${fileName}:`, e);
        }
    });

    return result;
};

/** Очищает имя файла от недопустимых символов. */
const sanitizeFileName = (value: string): string => {
    return value.replace(/[^a-zA-Z0-9-_]/g, "_").slice(0, 40);
};

/**
 * Очищает временные SVG-файлы штрихкодов после генерации.
 */
export const cleanupBarcodeFiles = (files: PreparedBarcodeFile[]): void => {
    const fs = window.require("fs");
    const removed = new Set<string>();
    files.forEach(({ filePath }) => {
        if (removed.has(filePath)) return;
        removed.add(filePath);
        try {
            if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (e) {
            console.error(`Ошибка удаления ${filePath}:`, e);
        }
    });
};
