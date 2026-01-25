import { useProgressStore } from "@/js/store/useProgress";
import styles from './ProgressBar.module.css';
import { useEffect } from "react";

export const ProgressBar = () => {
    const isGenerating = useProgressStore((state) => state.isGenerating);
    const progress = useProgressStore((state) => state.progress);
    const setProgress = useProgressStore((state) => state.setProgress);

    // const startProcess = async (dataArray) => {
    //     setGenerating(true);
    //     const total = dataArray.length;

    //     for (let i = 0; i < total; i++) {
    //         // 1. Обновляем прогресс в UI
    //         const currentProgress = Math.round(((i + 1) / total) * 100);
    //         setProgress(currentProgress);

    //         // 2. Вызываем ExtendScript для обработки ОДНОЙ строки
    //         // Мы ждем завершения (Promise), прежде чем перейти к следующей
    //         await new Promise((resolve) => {
    //             const params = JSON.stringify(dataArray[i]);
    //             csInterface.evalScript(`processSinglePage('${params}', ${i})`, () => {
    //                 resolve();
    //             });
    //         });

    //         // 3. Небольшая пауза (0мс), чтобы React успел отрисовать прогрессбар
    //         await new Promise(r => setTimeout(r, 0));
    //     }
        
    //     setGenerating(false);
    //     alert("Генерация завершена!");
    // };

    // useEffect(() => {
    //     if (isGenerating) {
    //         for (let i = 0; i <= 100; i++) {
    //             setTimeout(() => { setProgress(i)}, 500);
    //         }
    //     }
    // }, [isGenerating, progress]);

    return (
        <div className={styles.progress}>
            {isGenerating && (
                <div className={styles.progressContainer}>
                    <div className={styles.progressBar} style={{ width: `${progress}%` }}></div>
                    <span>{progress}%</span>
                </div>
            )}
        </div>
    );
};
