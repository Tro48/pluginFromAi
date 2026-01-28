function getObjectKeys(obj) {
        var keys = [];
        for (var key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                keys.push(key);
            }
        }
        return keys;
    };

function findInGroup(groupObj, targetTypename) {
    // pageItems внутри группы содержит все вложенные элементы
    var children = groupObj.pageItems;
    
    for (var i = 0; i < children.length; i++) {
        var item = children[i];
        
        // Проверяем имя и тип (например, "TextFrame" или "PathItem")
        if (item.typename === targetTypename) {
            return item;
        }
    }
    return null; // Если ничего не нашли
}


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
        var allItems = doc.layers[0].pageItems;
        for (var i = 0; i < allItems.length; i++) {
            var item = doc.pageItems.getByName("VDP_" + targetName);
            if (item) {
                item.remove();
            }
    }
    } catch (e) {
        return '';
    }
}

function getVDPItemsList() {
    try {
        var doc = app.activeDocument;
        var allItems = doc.layers[0].pageItems;
        var vdpList = [];

        for (var i = 0; i < allItems.length; i++) {
            var item = allItems[i];
            // Проверяем, начинается ли имя объекта с "VDP_"
            if (item.typename === 'GroupItem' && item.name.indexOf("VDP_") === 0) {
                vdpList.push(item.name);
            }
        }
        // Возвращаем результат как строку
        return JSON.stringify(vdpList);
    } catch (e) {
        return JSON.stringify({ error: e.message });
    }
}

function exportBackgroundTemplate(params) {
    try {
        if (app.documents.length === 0) return "Ошибка: Документ не открыт";
        var doc = app.activeDocument;
        var data = JSON.parse(params);
        var vdpItems = data.vdpItems; 
        var tempPath = data.tempPath;
        var allItems = doc.layers[0].pageItems;

        if (allItems.length === 0) return "Ошибка: В документе нет объектов";

        // 1. Определяем элементы которые нужно скрыть
        var vdpItemsElements = []
        
        for (var i = 0; i < allItems.length; i++) {
            for (var j = 0; j < vdpItems.length; j++) {
                if (allItems[i].name === vdpItems[j]) {
                    allItems[i].hidden = true;
                    allItems[i].locked = true;
                    vdpItemsElements.push(allItems[i]);
                    break;
                }
            }
        }

        // 3. Сохраняем видимую часть в сжатом PDF
        var pdfOptions = new PDFSaveOptions();
        pdfOptions.preserveEditability = false;
        pdfOptions.optimization = true;
        pdfOptions.compressionType = 2;

        var bgFile = new File(tempPath);
        doc.saveAs(bgFile, pdfOptions);

        // 4. Удаляем видимые элементы
        for (var d = allItems.length - 1; d >= vdpItemsElements.length; d--) {
            try {
                if (allItems[d].hidden === false) {
                    allItems[d].remove();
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
        placedBg.locked = true;

        // 6. Показываем все оставшиеся элементы
        for (var s = 0; s < vdpItemsElements.length; s++) {
            vdpItemsElements[s].locked = false;
            vdpItemsElements[s].hidden = false;
        }

        return "Экспортировано. Ссылка на фон добавлена.";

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

function drawData(data){
    try {
        // Проверяем, что data — это строка и не пустая
        if (!data || typeof data !== 'string') {
            return "Ошибка: data должна быть JSON строкой";
        }
        var rowData = JSON.parse(data);
        var doc = app.activeDocument;
        if(!rowData || !doc) return;

        var allItems = doc.layers[0].pageItems;
        for (var i = 0; i < rowData.length; i++) {
            var column = rowData[i];
            var columnNames = getObjectKeys(column);
            var index = 0;
            for (var j = allItems.length -1 ; j > -1 ; j--) {
                var item = allItems[j];
                if (!item.locked && item.name === "VDP_" + columnNames[0]) {
                    var titleText = findInGroup(item, "TextFrame");   
                    var bgShape = findInGroup(item, "PathItem");
                    if(titleText) {
                        titleText.contents = column[columnNames[0]][index];
                        var charAttribs = titleText.textRange.characterAttributes;
                        var textColor = new RGBColor();
                        textColor.red = 0;
                        textColor.green = 0;
                        textColor.blue = 0;
                        charAttribs.fillColor = textColor;
                    }
                    if(bgShape) {
                        bgShape.remove()
                    }
                    index++
                    item.locked = true;
                }
            } 
       }
       for (var p = 0; p < allItems.length; p++) {
        if(allItems[p].locked) {
            allItems[p].locked = false;
        }
       }
    } catch (error) {
        alert(error)
    }

}
