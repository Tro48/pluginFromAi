import { useState } from "react";
import { useCSInterface } from "../store/useCSInterface";
import { mergeAndCleanup } from "../lib/utils/mergeAndCleanupPdf";
import { optimizePdfWithGhostscript } from "../lib/utils/pdfOptimize";
import {
    prepareBarcodeFiles,
    cleanupBarcodeFiles,
    type BarcodeSettings,
    type PreparedBarcodeFile,
} from "../lib/utils/prepareBarcodes";
import type { VdpRow, GenerateBatchOptions } from "../types/typesUseCSInterface";
import type { GenerateCode } from "../lib/utils/genCode";

/**
 * Хук генерации тиража VDP.
 *
 * До рефакторинга: processDBRows делал синхронный forEach по строкам датасета и
 * на КАЖДУЮ строку дёргал отдельный evalScript round-trip (drawData → savePdf).
 * При тираже 100 строк = 200+ перелётов через CEP-мост без сериализации (race conditions).
 *
 * Теперь: весь датасет передаётся ОДНИМ вызовом generateBatch, цикл выполняется
 * внутри ExtendScript. Прогресс приходит обратно через CSEvent (generationProgress).
 * Штрихкоды готовятся на стороне Node (SVG в temp) и размещаются через placedItems.
 */
export const useGeneration = (
    dataBase: Map<string, string[]>,
    barcodeSettings: GenerateCode,
    optimizeMode: "native" | "ghostscript"
) => {
    const saveBgTemplate = useCSInterface((state) => state.saveBgTemplate);
    const bgpath = useCSInterface((state) => state.bgpath);
    const tempFolderPath = useCSInterface((state) => state.tempFolderPath);
    const generateBatch = useCSInterface((state) => state.generateBatch);
    const clearTempFolder = useCSInterface((state) => state.clearTempFolder);
    const previewFirstPage = useCSInterface((state) => state.previewFirstPage);
    const saveDialog = useCSInterface((state) => state.saveDialog);
    const [isGenerate, setIsGenerate] = useState(false);

    /**
     * Преобразует Map-датасет в массив строк для пакетной обработки.
     * Каждая строка — объект { columnName: value }.
     */
    const buildRows = (): VdpRow[] => {
        const keys = Array.from(dataBase.keys());
        if (keys.length === 0) return [];
        const rowCount = dataBase.get(keys[0])?.length ?? 0;
        const rows: VdpRow[] = [];
        for (let i = 0; i < rowCount; i++) {
            const row: VdpRow = {};
            for (const key of keys) {
                row[key] = dataBase.get(key)?.[i] ?? "";
            }
            rows.push(row);
        }
        return rows;
    };

    /**
     * Готовит SVG-файлы штрихкодов для каждой VDP-колонки, выровненные по строкам.
     * Возвращает массив-массивов: barcodes[rowIndex] = [{ columnName, value, filePath }]
     */
    const prepareAllBarcodes = (
        rows: VdpRow[],
        keys: string[]
    ): PreparedBarcodeFile[][] => {
        const barcodeKeys = keys.length > 0 ? [keys[0]] : [];
        if (barcodeKeys.length === 0) return rows.map(() => []);

        const columnName = barcodeKeys[0];
        const settings: BarcodeSettings = {
            type: barcodeSettings.type,
            rotate: barcodeSettings.rotate,
            includetext: barcodeSettings.includetext,
            backgroundcolor: barcodeSettings.backgroundcolor,
            color: barcodeSettings.color,
            fontSize: barcodeSettings.fontSize,
            transparent: barcodeSettings.transparent,
        };

        const allValues = rows.map((r) => r[columnName] ?? "");
        const files = prepareBarcodeFiles(columnName, allValues, settings, tempFolderPath);

        // files выровнен по индексам всехValues; маппим обратно на строки.
        const byValue = new Map<string, PreparedBarcodeFile>();
        files.forEach((f) => byValue.set(f.value, f));

        return rows.map((r) => {
            const v = r[columnName] ?? "";
            const f = byValue.get(v);
            return f ? [f] : [];
        });
    };

    const generation = async () => {
        try {
            setIsGenerate(true);

            const keys = Array.from(dataBase.keys());
            const rows = buildRows();
            if (rows.length === 0) {
                alert("Нет данных для генерации");
                setIsGenerate(false);
                return;
            }

            // 1. Готовим фон (один placed-фон на весь тираж, не per-page).
            saveBgTemplate(bgpath);

            // 2. Готовим штрихкоды на стороне Node (SVG в temp).
            const barcodes = prepareAllBarcodes(rows, keys);

            // 3. Очищаем temp от предыдущих прогонов.
            clearTempFolder();

            const pageNames = rows.map((_, i) => `${i + 1}`);
            const options: GenerateBatchOptions = {
                tempPath: tempFolderPath,
                pageNames,
                pdf: {
                    preserveEditability: false,
                    optimization: true,
                    compressionType: 2,
                },
            };

            // 4. ОДИН round-trip: весь цикл внутри ExtendScript.
            const result = await generateBatch(rows, options, barcodes);

            // 5. Очищаем временные SVG-штрихкоды.
            cleanupBarcodeFiles(barcodes.flat());

            if (!result.success) {
                alert(`Ошибка генерации: ${result.error}`);
                setIsGenerate(false);
                return;
            }

            // 6. Диалог сохранения и финальная сборка PDF.
            saveDialog(async (fileSavePath: string) => {
                if (fileSavePath && fileSavePath !== "null") {
                    try {
                        // Путь A (нативный): мерж временных страниц в один PDF.
                        // Путь B (Ghostscript): постобработка для де-дупликации ресурсов.
                        await mergeAndCleanup(tempFolderPath, fileSavePath);
                        if (optimizeMode === "ghostscript") {
                            await optimizePdfWithGhostscript(fileSavePath);
                        }
                    } catch (err) {
                        alert(err);
                    }
                }
                setIsGenerate(false);
            });
        } catch (error) {
            alert(error);
            setIsGenerate(false);
        }
    };

    /**
     * Превью первой строки датасета в текущем документе (без экспорта PDF).
     * Позволяет пользователю проверить маппинг колонок и placement штрихкодов
     * перед запуском генерации всего тиража.
     */
    const previewFirst = async () => {
        const keys = Array.from(dataBase.keys());
        const rows = buildRows();
        if (rows.length === 0) {
            alert("Нет данных для превью");
            return;
        }
        const firstRow = rows[0];
        const barcodes = prepareAllBarcodes([firstRow], keys)[0];
        const result = await previewFirstPage(firstRow, barcodes);
        // Очищаем временные SVG превью, они не нужны после placement.
        cleanupBarcodeFiles(barcodes);
        if (!result.success) {
            alert(`Ошибка превью: ${result.error}`);
        }
    };

    return { generation, previewFirst, isGenerate, setIsGenerate };
};
