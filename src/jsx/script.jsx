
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

function selectObject(textContent) {
    try {
        var doc = app.activeDocument;
        var selection = doc.selection;
        if (selection.length === 0) return "Ошибка: ничего не выделено";

        var data = JSON.parse(textContent);
        var originalObj = selection[0];

        // 1. Создаем группу
        var targetGroup = doc.groupItems.add();
        targetGroup.name = "VDP_" + data.newName;

        // 2. Дублируем исходный объект внутрь группы (как фон)
        var bgCopy = originalObj.duplicate(targetGroup, ElementPlacement.PLACEATBEGINNING);
        var targetWidth = bgCopy.width * 0.5;
        var targetHeight = bgCopy.height * 0.5;
        var newColor = new RGBColor();
        newColor.red = 61;
        newColor.green = 61;
        newColor.blue = 61;

        bgCopy.filled = true; // Убеждаемся, что заливка включена
        bgCopy.fillColor = newColor;
        
        // 3. Рассчитываем координаты центра объекта
        var bounds = bgCopy.visibleBounds; // [left, top, right, bottom]
        var centerX = bounds[0] + (Math.abs(bounds[2] - bounds[0]) / 2);
        var centerY = bounds[1] - (Math.abs(bounds[1] - bounds[3]) / 2);

        // 4. Создаем Point Text внутри группы
        var pointText = targetGroup.textFrames.add();
        pointText.contents = data.newName;
        pointText.name = "LABEL_" + data.newName;
        // 6. Стиль текста
        var charAttribs = pointText.textRange.characterAttributes;
        charAttribs.size = 14;

        // Цвет (черный)
        var textColor = new RGBColor();
        textColor.red = 230;
        textColor.green = 230;
        textColor.blue = 230;
        charAttribs.fillColor = textColor;

        // 5. Настройка выравнивания (по центру)
        // Для Point Text важно сначала задать выравнивание, а потом позицию
        pointText.textRange.paragraphAttributes.justification = Justification.CENTER;
        
        // Позиционируем точку привязки текста в центр объекта
        var textHeight = pointText.height;
        pointText.position = [centerX, centerY + (textHeight / 2)]; 

        pointText.textRange.characterAttributes.horizontalScale = 100;
        var currentWidth = pointText.width;
        var currentHeight = pointText.height;
        var newScaleX = (targetWidth / currentWidth) * 100;
        if (newScaleX > 200) newScaleX = 200;
        if (newScaleX < 10) newScaleX = 10;
        var newScaleY = (targetHeight / currentHeight) * 100;
        if (newScaleY > 200) newScaleY = 200;
        if (newScaleY < 10) newScaleY = 10;
        var centerX = bounds[0] + (Math.abs(bounds[2] - bounds[0]) / 2);
        pointText.position = [centerX, pointText.position[1]];
        
        pointText.textRange.characterAttributes.horizontalScale = newScaleX;
        pointText.textRange.characterAttributes.verticalScale = newScaleY;

        // Корректировка позиции для точного центрирования текста по его геометрическому центру
        var textBounds = pointText.visibleBounds;
        var textCenterX = textBounds[0] + (textBounds[2] - textBounds[0]) / 2;
        var textCenterY = textBounds[1] - (textBounds[1] - textBounds[3]) / 2;
        var offsetX = textCenterX - centerX;
        var offsetY = textCenterY - centerY;
        pointText.position = [pointText.position[0] - offsetX, pointText.position[1] - offsetY];
        originalObj.selected = false;
        targetGroup.selected = true;
        return "OK";
    } catch (e) {
        return "JSX Error: " + e.message;
    }
}

function delObject(targetName) {
    try {
        var doc = app.activeDocument;
        var item = doc.pageItems.getByName("VDP_" + targetName);
        if (item) {
            item.remove();
        }
    } catch (e) {
        return '';
    }
}

function getVDPItemsListLength() {
    try {
        var doc = app.activeDocument;
        var allItems = doc.layers[0].pageItems;
        var vdpList = [];

        for (var i = 0; i < allItems.length; i++) {
            var item = allItems[i];
            // Проверяем, начинается ли имя объекта с "VDP_"
            if (item.typename === 'GroupItem' && item.name.indexOf("VDP_") === 0) {
                vdpList.push({
                    name: item.name,
                    type: item.typename,
                    // Добавляем координаты для превью в UI, если нужно
                    bounds: [
                        Math.round(item.visibleBounds[0]), // Left
                        Math.round(item.visibleBounds[1])  // Top
                    ]
                });
            }
        }
        // Возвращаем результат как строку
        return vdpList.length.toString();
    } catch (e) {
        return JSON.stringify({ error: e.message });
    }
}

function exportBackgroundTemplate(params) {
    try {
        if (app.documents.length === 0) return "Ошибка: Документ не открыт";
        var doc = app.activeDocument;
        var data = JSON.parse(params);
        var count = parseInt(data.count); 
        var tempPath = data.tempPath;
        var layers = doc.layers;
        if (isNaN(count) || count <= 0) return "Ошибка: неверное количество элементов для экспорта";

        var allItems = [];
        var noGroupItems = [];

        if (layers.length === 1) {
        for (var i = 0; i < doc.pageItems.length; i++) {
            var item = doc.pageItems[i];
            if (item.parent.name === layers[0].name && item.typename === "GroupItem" ) {
                allItems.push(item);
            }
            if (item.parent.name === layers[0].name && item.typename !== "GroupItem" ) {
                noGroupItems.push(item);
            }
        }}
        var totalItems = allItems.length;
        alert("Всего групповых объектов в документе: " + totalItems);
        alert("Экспортируемых объектов: " + count);

        if (totalItems === 0) return "Ошибка: В документе нет объектов";
        if (count > totalItems) count = totalItems;

        // 1. Определяем нижние count элементов
        var targetElements = [];
        var startIndex = totalItems - count;
        
        for (var i = startIndex; i < totalItems; i++) {
            targetElements.push(allItems[i]);
        }

        // 2. Скрываем все элементы кроме нижних count
        for (var j = 0; j < totalItems; j++) {
            var isTarget = false;
            for (var k = 0; k < targetElements.length; k++) {
                if (allItems[j] === targetElements[k]) {
                    isTarget = true;
                    break;
                }
            }
            if (isTarget) {
                allItems[j].hidden = false;
                allItems[j].locked = false;
            } else {
                allItems[j].hidden = true;
            }
        }
        for (var n = 0; n < noGroupItems.length; n++) {
            noGroupItems[n].hidden = true;
        }

        // 3. Сохраняем видимую часть в сжатом PDF
        var pdfOptions = new PDFSaveOptions();
        pdfOptions.preserveEditability = false;
        pdfOptions.optimization = true;
        pdfOptions.compressionType = 2;

        var bgFile = new File(tempPath);
        doc.saveAs(bgFile, pdfOptions);

        // 4. Удаляем видимые элементы (targetElements)
        for (var d = 0; d < targetElements.length; d++) {
            try {
                if (targetElements[d].typename !== "Artboard") {
                    targetElements[d].remove();
                }
            } catch (e) {
                // Уже удален
            }
        }

        // 5. Добавляем ссылку на сжатый файл
        var placedBg = doc.placedItems.add();
        placedBg.file = bgFile;
        
        var ab = doc.artboards[0];
        placedBg.position = [ab.artboardRect[0], ab.artboardRect[1]];

        // Отправляем ссылку в самый низ
        placedBg.zOrder(ZOrderMethod.SENDTOBACK);
        if (doc.pageItems[doc.pageItems.length - 2].typename !== 'GroupItem') {
            placedBg.zOrder(ZOrderMethod.BRINGFORWARD);
        }

        // 6. Показываем все оставшиеся элементы
        for (var s = 0; s < doc.pageItems.length; s++) {
            doc.pageItems[s].hidden = false;
        }

        return "Экспортировано " + count + " элементов. Ссылка на фон добавлена.";

    } catch (e) {
        return "JSX Error: " + e.message + " (Line: " + e.line + ")";
    }
}

function savePdf(params){
    try {
        var doc = app.activeDocument;
        var data = JSON.parse(params);
        var tempPath = data.tempPath;
        var pdfOptions = new PDFSaveOptions();
        pdfOptions.preserveEditability = false;
        pdfOptions.optimization = true;
        pdfOptions.compressionType = 2;

        var pdfFile = new File(tempPath);
        doc.saveAs(pdfFile, pdfOptions);
        return "PDF сохранен по пути: " + tempPath;
    } catch (error) {
        return "JSX Error: " + error.message;
    }
}
