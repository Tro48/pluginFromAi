
function getActiveFrame() {
var doc = app.activeDocument;
    var selection = doc.selection; // Массив всех выделенных объектов
    
    if (selection.length === 0) {
        return "Ничего не выделено";
    }

    var data = [];

    for (var i = 0; i < selection.length; i++) {
        var item = selection[i];
        var info = {
            type: item.typename, // Например, "PathItem", "GroupItem", "TextFrame"
            name: item.name || "Без имени",
            width: Math.round(item.width),
            height: Math.round(item.height),
            visible: item.visible,
            opacity: item.opacity
        };

        // Если это текстовый объект, получаем текст
        if (item.typename === "TextFrame") {
            info.content = item.contents;
        }

        // Получаем цвет заливки (если это векторный путь)
        if (item.typename === "PathItem" && item.filled) {
            if (item.fillColor.typename === "RGBColor") {
                info.color = [item.fillColor.red, item.fillColor.green, item.fillColor.blue];
            } else if (item.fillColor.typename === "CMYKColor") {
                info.color = [item.fillColor.cyan, item.fillColor.magenta, item.fillColor.yellow, item.fillColor.black];
            }
        }

        data.push(info);
    }

    // Возвращаем данные в виде JSON-строки, чтобы React мог их прочитать
    return JSON.stringify(data);
}
