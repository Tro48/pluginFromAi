// import { useEffect, useState } from "react";
import { getRowCount } from "../lib/utils/getRowCount";
import { processDBRows } from "../lib/utils/processDBRows";
import { useCSInterface } from "../store/useCSInterface";


export const useGeneration = (dataBase:Map<string, string[]>) => {
    const saveBgTemplate = useCSInterface((state)=> state.saveBgTemplate);
    const bgpath = useCSInterface((state)=> state.bgpath);
    const vdpItems = useCSInterface((state)=> state.vdpItems);
    const getActiveFrames = useCSInterface((state)=> state.getActiveFrames);
    const drawData = useCSInterface((state)=> state.drawData);
    // const activeFrames = useCSInterface((state)=> state.activeFrames);
    // const [activeFramesNames, setActiveFramesNames] = useState<string[]>([]);

    // useEffect(()=>{
    //     if (!activeFrames.length) return;
    //     activeFrames.forEach((frame)=>{
    //         setActiveFramesNames([...activeFramesNames, frame.name])
    //     })
    // },[activeFrames, activeFramesNames])

    const generation = () => {
        saveBgTemplate(bgpath);
        getActiveFrames();
        processDBRows(dataBase, getRowCount(vdpItems, 0), (row)=>{
            const data = JSON.stringify(row);
            drawData(data);
        })
    }

    return {generation}
}
