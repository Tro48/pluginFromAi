import {create} from 'zustand';
import CSInterface from "@/js/lib/cep/csinterface";
import scriptJsx from "@/jsx/script.jsx?raw-jsx";
import { SelectedObject } from '../types/typesUseCSInterface';
import Papa from "papaparse";

interface UseCSInterface {
    CSInterface: CSInterface,
    activeFrames: SelectedObject[],
    init: () => void,
    getActiveFrames: () => void,
    saveDataBase: (db: Map<string, string[]>) => void,
    selectObject: (name: string) => void,
    clearObject: (targetName: string) => void,
}

export const useCSInterface = create<UseCSInterface>((set, get) => ({
    CSInterface: new CSInterface(),
    activeFrames: [],
    init: () => {
        const { CSInterface } = get();
        // Загружаем только основной файл скрипта один раз
        CSInterface.evalScript(scriptJsx, () => {
            console.log("ExtendScript логика загружена");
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
                  // if(!columnValues?.[rowIndex]) return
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
        // Превращаем объект в строку и передаем как аргумент функции в JSX
        const script = `selectObject('${JSON.stringify(data)}')`;
        
        CSInterface.evalScript(script, () => {})},
    clearObject: (targetName) => {
        const {CSInterface} = get();
        const script = `delObject('${targetName}')`;
        CSInterface.evalScript(script, () => {})
    }
}))
