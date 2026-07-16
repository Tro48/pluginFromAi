import CSInterface from "@/js/lib/cep/csinterface";
import scriptJsx from "@/jsx/script.jsx?raw-jsx";
import Papa from "papaparse";
import { create } from 'zustand';
import {
    SelectedObject,
    VdpRow,
    GenerateBatchOptions,
    GenerateBatchResult,
} from '../types/typesUseCSInterface';
import { evalScriptAsync } from '../lib/utils/evalScriptPromise';
import { PreparedBarcodeFile } from '../lib/utils/prepareBarcodes';
const path = window.require('path');
const os = window.require('os');
const tempFolder = os.tmpdir(); // Например: C:\Users\Admin\AppData\Local\Temp

interface UseCSInterface {
    CSInterface: CSInterface,
    activeFrames: SelectedObject[],
    vdpItems: string[],
    bgpath: string,
    tempFolderPath: string,
    pageNames: string[],
    init: () => void,
    getActiveFrames: () => void,
    saveDataBase: (db: Map<string, string[]>) => void,
    selectObject: (name: string) => void,
    clearObject: (targetName: string) => void,
    saveBgTemplate: (filePath:string) => void,
    duplicateLastArtboard: () => void,
    savePdf: (filePath: string, fileName: string) => void,
    drawData: (data:{[key:string]: string[]}[]) => void,
    setPageNames: (name:string[]) => void,
    saveDialog: (collback:(filePath:string)=>void) => void,
    /**
     * Один round-trip на весь тираж: весь цикл по строкам выполняется внутри
     * ExtendScript (generateBatch). Заменяет старый процесс из processDBRows +
     * useGeneration, делавших отдельный evalScript на каждую строку.
     */
    generateBatch: (
        rows: VdpRow[],
        options: GenerateBatchOptions,
        barcodes?: PreparedBarcodeFile[][]
    ) => Promise<GenerateBatchResult>,
    /** Очистка временных PDF-страниц из temp-папки. */
    clearTempFolder: () => void,
    /**
     * Превью первой страницы тиража: подстановка данных нулевой строки в документ
     * без экспорта PDF. Полезно для проверки маппинга перед генерацией всего тиража.
     * Возвращает успех/неудачу.
     */
    previewFirstPage: (
        row: VdpRow,
        barcodes?: PreparedBarcodeFile[]
    ) => Promise<{ success: boolean; error?: string }>,
}

export const useCSInterface = create<UseCSInterface>((set, get) => ({
    CSInterface: new CSInterface(),
    activeFrames: [],
    vdpItems: [],
    pageNames: [],
    bgpath: path.join(tempFolder, 'ai_bg_template.pdf').replace(/\\/g, '/'),
    tempFolderPath: path.join(tempFolder, 'ai_temp').replace(/\\/g, '/'),
    init: () => {
        const { CSInterface, tempFolderPath } = get();
        const fs = window.require('fs');
        
        // Создаем папку ai_temp, если она не существует
        try {
            if (!fs.existsSync(tempFolderPath)) {
                fs.mkdirSync(tempFolderPath, { recursive: true });
                console.log("Папка ai_temp создана:", tempFolderPath);
            } else {
                console.log("Папка ai_temp уже существует:", tempFolderPath);
            }
        } catch (error) {
            console.error("Ошибка создания папки ai_temp:", error);
        }
        
        // Загружаем только основной файл скрипта один раз
        CSInterface.evalScript(scriptJsx, (result: string) => {
            console.log("Результат загрузки скрипта:", result);
            if (result && result !== "undefined") {
                alert("Ошибка загрузки ExtendScript: " + result);
            } else {
                console.log("ExtendScript логика загружена");
            }
        });
    },
    getActiveFrames: () => {
        const {CSInterface} = get();
        CSInterface.evalScript('getActiveFrame();', (data: string)=> { 
            try {
                if (data === "Ничего не выделено") {
                    set((state)=>({...state, activeFrames: []}))
                } else {
                    const parsedData: SelectedObject[] = JSON.parse(data);
                    set((state)=>({...state, activeFrames: parsedData}))
                }
            } catch (error)  {
                alert(error)
            }
        });
    },
    saveDataBase: (db: Map<string, string[]>) => {
        const {CSInterface} = get();
              const fs = window.require('fs');
              const headers = Array.from(db.keys());
              const csvData: Record<string, string>[] = [];
              const maxRows = Math.max(...Array.from(db.values()).map(arr => arr.length));
              for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
                const row: Record<string, string> = {};
                for (const header of headers) {
                  const columnValues = db.get(header);
                  row[header] = columnValues?.[rowIndex] ?? '';
                }
                csvData.push(row);
              }
                const csv = Papa.unparse(csvData, {
                header: true,
                delimiter: ';',
                quotes: false,
                })
            
                CSInterface.evalScript('File.saveDialog("Сохранить Базу Данных", "*.csv").fsName', (filePath: string)=>{
                  if (filePath && filePath !== 'null') {
                    try {
                      fs.writeFileSync(filePath, csv, 'utf8');
                      alert(`Файл сохранен в ${filePath}`);
                    } catch {
                      alert(`Ошибка записи`)
                    }
                  }
                })
    },
    selectObject: (name) => {
        const {CSInterface} = get();
        const data = { newName: name};
        CSInterface.evalScript(`selectObject('${JSON.stringify(data)}')`, () => {})
        CSInterface.evalScript('getVDPItemsList()', (data:string) => {
            const vdpItems = JSON.parse(data);
            set((state)=>({...state, vdpItems: vdpItems}))
        })
    },      
    clearObject: (targetName) => {
        const {CSInterface} = get();
        const script = `delObject('${targetName}')`;
        CSInterface.evalScript(script, () => {})
        CSInterface.evalScript('getVDPItemsList()', (data:string) => {
            const vdpItems = JSON.parse(data);
            set((state)=>({...state, vdpItems: vdpItems}))
        })
    },
    saveBgTemplate: (filePath:string) => {
        const {vdpItems } = get();
        const {CSInterface} = get();
        const params = JSON.stringify({
            tempPath: filePath,
            vdpItems
        });

        const script = `exportBackgroundTemplate('${params}')`;
        CSInterface.evalScript(script, (data:string) => { 
            set((state)=>({...state, bgpath: filePath}))
        })
    },
    duplicateLastArtboard: () => {
        const {CSInterface} = get();
        CSInterface.evalScript('duplicateLastArtboard()', (data:string) => { 
            alert(data) 
        })
    },
    savePdf: (filePath: string, fileName: string) => {
        const {CSInterface} = get();
        const params = {
            tempPath: filePath + '/' + fileName,
        }
        const script = `savePdf('${JSON.stringify(params)}')`;
        CSInterface.evalScript(script, (data:string) => {})
    },
    drawData: (data:{[key:string]: string[]}[]) => {
        const {CSInterface} = get();
        const newItem = JSON.stringify(data)
            CSInterface.evalScript(`drawData(${JSON.stringify(newItem)})`, () => { 
        })
    },
    setPageNames: (name:string[]) => {
        set((state)=>({...state, pageNames: name}))
    },
    saveDialog: (collback:(filePath:string)=>void) => {
        const {CSInterface} = get();
        CSInterface.evalScript(`File.saveDialog("Сохранить pdf", "*.pdf").fsName`, collback)
    },
    generateBatch: async (
        rows,
        options,
        barcodes
    ) => {
        const { CSInterface } = get();
        try {
            // barcodes передаём как массив-массивов, выровненный по строкам (по одной
            // записи на строку датасета; undefined → пустой массив). Подробности в script.jsx.
            const barcodesArg = barcodes ?? rows.map(() => []);

            const script =
                `generateBatch(${JSON.stringify(JSON.stringify(rows))}, ` +
                `${JSON.stringify(JSON.stringify({ ...options, barcodes: barcodesArg }))})`;

            const result = await evalScriptAsync(CSInterface, script);

            // generateBatch возвращает "OK: N" или "ERROR: ..."
            if (typeof result === "string" && result.indexOf("ERROR:") === 0) {
                return {
                    success: false,
                    count: 0,
                    pages: [],
                    error: result.slice(7).trim(),
                };
            }

            const countMatch = typeof result === "string" ? result.match(/OK:\s*(\d+)/) : null;
            const count = countMatch ? parseInt(countMatch[1], 10) : rows.length;

            return {
                success: true,
                count,
                pages: options.pageNames,
            };
        } catch (e) {
            return {
                success: false,
                count: 0,
                pages: [],
                error: e instanceof Error ? e.message : String(e),
            };
        }
    },
    clearTempFolder: () => {
        const { tempFolderPath } = get();
        const fs = window.require('fs');
        try {
            if (!fs.existsSync(tempFolderPath)) return;
            const files = fs.readdirSync(tempFolderPath);
            files.forEach((name: string) => {
                if (name.toLowerCase().endsWith('.pdf')) {
                    try {
                        fs.unlinkSync(path.join(tempFolderPath, name));
                    } catch {
                        // игнорируем ошибку удаления конкретного файла
                    }
                }
            });
        } catch (e) {
            console.error("Ошибка очистки temp-папки:", e);
        }
    },
    previewFirstPage: async (row, barcodes) => {
        const { CSInterface } = get();
        try {
            // Вызываем _applyRowToDocument напрямую для превью (без экспорта PDF).
            // Параметр barcodes передаём как объект { columnName: filePath }.
            const barcodesMap: { [k: string]: string } = {};
            if (barcodes) {
                barcodes.forEach((b) => {
                    barcodesMap[b.columnName] = b.filePath;
                });
            }
            const script = `_applyRowToDocument(${JSON.stringify(JSON.stringify(row))}, ${JSON.stringify(JSON.stringify(barcodesMap))})`;
            const result = await evalScriptAsync(CSInterface, script);
            return { success: true, error: typeof result === "string" && result ? result : undefined };
        } catch (e) {
            return {
                success: false,
                error: e instanceof Error ? e.message : String(e),
            };
        }
    },
}));
