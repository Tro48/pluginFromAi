import CSInterface from "@/js/lib/cep/csinterface";
import scriptJsx from "@/jsx/script.jsx?raw-jsx";
import Papa from "papaparse";
import { create } from 'zustand';
import { SelectedObject } from '../types/typesUseCSInterface';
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
    saveDialog: (collback:(filePath:string)=>void) => void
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
    }
}))
