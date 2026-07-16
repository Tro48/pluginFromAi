import { useProgressStore } from "@/js/store/useProgress";
import styles from './ProgressBar.module.css';
import { useEffect } from "react";
import { listenTS } from "@/js/lib/utils/bolt";

/**
 * Прогресс-бар генерации тиража.
 *
 * Обратный канал из ExtendScript: script.jsx шлёт CSEvent "generationProgress"
 * на каждой итерации цикла (через PlugPlugExternalObject). Здесь мы подписываемся
 * на это событие через listenTS и обновляем store прогресса.
 *
 * Заменяет закомментированный polling-подход, где прогресс считался вручную
 * через setTimeout на каждый evalScript round-trip.
 */
export const ProgressBar = () => {
    const isGenerating = useProgressStore((state) => state.isGenerating);
    const progress = useProgressStore((state) => state.progress);
    const setProgress = useProgressStore((state) => state.setProgress);
    const setGenerating = useProgressStore((state) => state.setGenerating);

    useEffect(() => {
        // Подписка на прогресс из ExtendScript (один round-trip, события внутри цикла).
        const unsubscribeProgress = listenTS("generationProgress", (data) => {
            setProgress(data.percent);
        });

        // Завершение генерации — сбрасываем прогресс.
        const unsubscribeComplete = listenTS("generationComplete", () => {
            setProgress(100);
        });

        // Ошибка генерации — показываем прогресс как есть (хук покажет alert).
        const unsubscribeError = listenTS("generationError", () => {
            setGenerating(false);
        });

        return () => {
            unsubscribeProgress();
            unsubscribeComplete();
            unsubscribeError();
        };
    }, [setProgress, setGenerating]);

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
