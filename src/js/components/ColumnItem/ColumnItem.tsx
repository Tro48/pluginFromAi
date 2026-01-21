import { useEffect, useState } from "react";
import styles from './ColumnItem.module.css';
import CSInterface from "@/js/lib/cep/csinterface";
import scriptJsx from "@/jsx/script.jsx?raw-jsx";

 interface InfoFrame {
            type: string, 
            name: string,
            width: number,
            height: number,
            visible: boolean | undefined,
            opacity: number
        }

export const ColumnItem = ({column}:{column:[string, string[]]}) => {
      const [ frameData, setFrameData ] = useState<InfoFrame | null>(null);
      const [frameName, setFrameName] = useState<string>('');
      const csInterface = new CSInterface();
      const addDataFrame = () => {
        csInterface.evalScript(scriptJsx + '; getActiveFrame();', (data:string)=> {
                if (data === "Ничего не выделено") {
                    setFrameData(null)
            } else {
                const parsedData: InfoFrame[] = JSON.parse(data);
                setFrameData(parsedData[0])
            }
            });
      }

      useEffect(() => {
        if (!frameData) {
            setFrameName('')
        }else {
            setFrameName(frameData.type)
        }
      }, [frameData])

    return  (
        <li onClick={addDataFrame} key={column[0]} className={`${styles.dbItem} ${frameData? styles.dbItemActive: ''}`}>
            <p className={styles.dbHeader}>{column[0]}</p>
            <p className={styles.dbValue}>{`${column[1][0]}...${column[1][column[1].length -1]}`}</p>
            <p>{frameName}</p>
        </li>)
}
