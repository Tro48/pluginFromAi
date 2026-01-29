
const fs = window.require('fs');
const path = window.require('path');
import { PDFDocument } from 'pdf-lib';

export const mergeAndCleanup = async (tempDirPath:string, outputPath:string) => {
    try {
        const filesFromFolder = fs.readdirSync(tempDirPath);
        const fileNames =  await filesFromFolder.filter(name => name.toLowerCase().endsWith('.pdf'))
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
        const mergedPdf = await PDFDocument.create();
        for (const fileName of fileNames) {
            const filePath = path.join(tempDirPath, fileName);
            
            if (fs.existsSync(filePath)) {
                const bytes = fs.readFileSync(filePath);
                const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
                const pages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
                pages.forEach(page => mergedPdf.addPage(page));
            }
        }
        // 5. Финализация (убеждаемся, что дождались завершения save)
        const pdfBytes = await mergedPdf.save();
        fs.writeFileSync(outputPath, Buffer.from(pdfBytes));

        // 6. Удаление временных файлов
        fileNames.forEach(name => {
            const p = path.join(tempDirPath, name);
            try { fs.unlinkSync(p); } catch(e) {alert(e)}
        });
    } catch (error) {
        alert(error)
    }
};
