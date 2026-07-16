import { child_process, fs } from "../cep/node";

/**
 * Постобработка PDF через Ghostscript для де-дупликации ресурсов и сжатия (Этап 4, Путь B).
 *
 * Применяется для больших тиражей (тысячи страниц), где нативный multi-page экспорт
 * Illustrator не обеспечивает достаточной де-дупликации: каждый временный PDF может
 * содержать копию placed-фона, и итоговый файл разрастается.
 *
 * Ghostscript через Node child_process объединяет/сжимает ресурсы:
 *   gs -dPDFSETTINGS=/ebook -dCompatibilityLevel=1.4 -dDetectDuplicateImages=1
 *
 * Требует установленный Ghostscript в системе (gs на macOS/Linux, gswin64c на Windows).
 *
 * ВНИМАНИЕ: dPDFSETTINGS=/ebook перекодирует в RGB и понижает разрешение — подходит
 * для ознакомительных/бытовых копий. Для типографии (CMYK) следует использовать
 * пользовательский набор параметров (dPDFSETTINGS=/printer или кастомный).
 */
const getGhostscriptCommand = (): string => {
    // process.platform доступен в CEP Node-context ("--enable-nodejs" в cep.config.ts).
    return process.platform === "win32" ? "gswin64c" : "gs";
};

const isGhostscriptAvailable = (): boolean => {
    try {
        // Синхронная проверка наличия gs в системе.
        child_process.execSync(`${getGhostscriptCommand()} --version`, {
            stdio: "ignore",
        });
        return true;
    } catch {
        return false;
    }
};

/**
 * Оптимизирует PDF in-place через Ghostscript.
 *
 * @param filePath путь к PDF-файлу (будет перезаписан оптимизированной версией)
 * @param preset пресет сжатия: 'ebook' (по умолчанию, RGB/150dpi) или 'printer' (CMYK/300dpi)
 */
export const optimizePdfWithGhostscript = async (
    filePath: string,
    preset: "ebook" | "printer" = "ebook"
): Promise<void> => {
    if (!isGhostscriptAvailable()) {
        console.warn(
            "Ghostscript не найден в системе — оптимизация пропущена. " +
                "Установите gs (macOS/Linux) или gswin64c (Windows)."
        );
        return;
    }

    const gs = getGhostscriptCommand();
    const tempOutput = filePath.replace(/\.pdf$/i, "_optimized.pdf");

    // -dBATCH -dNOPAUSE -dQUIET: тихий пакетный режим.
    // -dDetectDuplicateImages=1: де-дупликация изображений (главная цель).
    // -sDEVICE=pdfwrite: реэкспорт в PDF.
    const args = [
        "-dBATCH",
        "-dNOPAUSE",
        "-dQUIET",
        `-dPDFSETTINGS=/${preset}`,
        "-dCompatibilityLevel=1.4",
        "-dDetectDuplicateImages=1",
        "-dDownsampleColorImages=true",
        "-dColorImageResolution=150",
        "-dDownsampleGrayImages=true",
        "-dGrayImageResolution=150",
        "-sDEVICE=pdfwrite",
        `-sOutputFile=${tempOutput}`,
        filePath,
    ];

    return new Promise((resolve, reject) => {
        const proc = child_process.spawn(gs, args, { stdio: "ignore" });

        proc.on("close", (code: number) => {
            if (code !== 0) {
                reject(new Error(`Ghostscript завершился с кодом ${code}`));
                return;
            }
            try {
                // Заменяем оригинал оптимизированной версией.
                fs.copyFileSync(tempOutput, filePath);
                fs.unlinkSync(tempOutput);
                resolve();
            } catch (e) {
                reject(e as Error);
            }
        });

        proc.on("error", (err: Error) => {
            reject(new Error(`Не удалось запустить Ghostscript: ${err.message}`));
        });
    });
};
