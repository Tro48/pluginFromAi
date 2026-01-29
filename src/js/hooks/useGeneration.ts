import { useState } from "react";
import { getRowCount } from "../lib/utils/getRowCount";
import { processDBRows } from "../lib/utils/processDBRows";
import { useCSInterface } from "../store/useCSInterface";
import { mergeAndCleanup } from "../lib/utils/mergeAndCleanupPdf";


export const useGeneration = (dataBase:Map<string, string[]>) => {
    const saveBgTemplate = useCSInterface((state)=> state.saveBgTemplate);
    const bgpath = useCSInterface((state)=> state.bgpath);
    const vdpItems = useCSInterface((state)=> state.vdpItems);
    const getActiveFrames = useCSInterface((state)=> state.getActiveFrames);
    const drawData = useCSInterface((state)=> state.drawData);
    const pageNames = useCSInterface((state) => state.pageNames);
    const setPageNames = useCSInterface((state)=> state.setPageNames);
    const savePdf = useCSInterface((state)=> state.savePdf);
    const tempFolderPath = useCSInterface((state)=> state.tempFolderPath);
    const saveDialog = useCSInterface((state)=> state.saveDialog);
    const [isGenerate, setIsGenerate] = useState(false);


    const generation = () => {
        try {
            setIsGenerate(true);
            saveBgTemplate(bgpath);
            getActiveFrames();
            let fileNameCont: number = 1;
            processDBRows(dataBase, getRowCount(vdpItems, 0), (row)=> {
                const fileName: string = `${fileNameCont}`;
                drawData(row);
                savePdf(tempFolderPath, fileName);
                setPageNames([...pageNames, fileName])
                fileNameCont++
            })
            saveDialog((fileSavePath) =>{
                if (fileSavePath && fileSavePath !== 'null') {
                    try {
                        mergeAndCleanup(tempFolderPath, fileSavePath).then(()=>{
                            setPageNames([])
                        });
                        
                    } catch(err) {
                        alert(err)
                    }
                  }
            })
            setIsGenerate(false);
        } catch (error) {
            alert(error);
        }
    }

    return {generation, isGenerate}
}
