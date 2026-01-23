import { useRef, useState } from "react";
import styles from './ColumnItem.module.css';
import { useCSInterface } from "@/js/store/useCSInterface";


export const ColumnItem = ({column }:{column:[string, string[]]}) => {
      const [isActive, setIsActive] = useState<boolean>(false);
      const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
      const clearObject = useCSInterface((state) => state.clearObject);
      const selectObject = useCSInterface((state) => state.selectObject);

      const handleClicks = (name:string) => {
        if (timerRef.current) {
            // --- ЭТО ДВОЙНОЙ КЛИК ---
            clearTimeout(timerRef.current);
            if(!isActive) return;
            clearObject(name);
            setIsActive(false)
            timerRef.current = null;
        } else {
            // --- ЭТО ОДИНОЧНЫЙ КЛИК (ждем 300мс) ---
            timerRef.current = setTimeout(() => {
                selectObject(column[0])
                setIsActive(true)
                timerRef.current = null;
            }, 300); // 300мс — стандартный интервал
        }
    };

    return  (
        <li className={styles.dbItem} key={column[0]} >
            <button onClick={()=>handleClicks(column[0])} type="button" className={`${styles.button} ${isActive? styles.buttonActive: ''}`}>
                <span className={styles.dbHeader}>{column[0]}</span>
                <span className={styles.dbValue}>{`${column[1][0]}...${column[1][column[1].length -1]}`}</span>
            </button>
        </li>)
}
