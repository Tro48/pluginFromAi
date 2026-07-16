export interface SelectedObject {
    type: 'PathItem' | 'GroupItem' | 'TextFrame'
    name: string
    width: number 
    height: number
    opacity: number
    color: number[]
}

/** Одна строка датасета: имя колонки VDP → значение подстановки. */
export type VdpRow = { [columnName: string]: string };

/** Колонка, для которой на стороне Node сгенерирован штрихкод/QR как SVG-файл. */
export type PreparedBarcode = {
    /** Имя VDP-колонки, в которую размещается штрихкод. */
    columnName: string;
    /** Путь к .svg файлу (temp-папка), который ExtendScript разместит через placedItems. */
    filePath: string;
};

/** Параметры генерации всего тиража (передаются одним вызовом в ExtendScript). */
export type GenerateBatchOptions = {
    /** Папка для временных PDF-страниц (нативный экспорт Illustrator). */
    tempPath: string;
    /** Имена страниц (по одной на строку датасета). */
    pageNames: string[];
    /** Опции сохранения PDF (нативный multi-page экспорт). */
    pdf: {
        preserveEditability: boolean;
        optimization: boolean;
        compressionType: number;
    };
};

/** Результат выполнения generateBatch. */
export type GenerateBatchResult = {
    success: boolean;
    count: number;
    pages: string[];
    error?: string;
};

