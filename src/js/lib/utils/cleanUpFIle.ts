const fs = window.require('fs');

const cleanup = (filePath:string) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log("Временный файл фона успешно удален");
        }
    } catch (err) {
        console.error("Ошибка при удалении файла:", err);
    }
};
export default cleanup;
