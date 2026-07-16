// =============================================================================
//  Ядро VDP-генерации (ExtendScript / ES3)
// =============================================================================
//  Файл загружается как сырая строка (?raw-jsx) и выполняется через evalScript.
//  Поэтому dispatchTS/CSXSEvent реализованы прямо здесь (без импортов).
//
//  Ключевая функция: generateBatch(rowsJson, optionsJson) — ВЕСЬ цикл по строкам
//  датасета выполняется ВНУТРИ Illustrator за один round-trip UI→Illustrator.
//  Раньше processDBRows + useGeneration делали отдельный evalScript на каждую
//  строку (drawData → savePdf), что давало 200+ round-trips на тираж 100.
// =============================================================================

// ---------- PlugPlugExternalObject для событий CSEvent (обратный канал в UI) ----------
var _plugPlugLoaded = false;
function _ensurePlugPlug() {
    if (_plugPlugLoaded) return true;
    try {
        if (typeof ExternalObject !== "undefined") {
            new ExternalObject("lib:PlugPlugExternalObject");
            _plugPlugLoaded = true;
            return true;
        }
    } catch (e) {
        // PlugPlug недоступен — события работать не будут, но генерация продолжится.
    }
    return false;
}

/**
 * Отправляет CSEvent обратно в UI (прогресс / ошибки / завершение).
 * namespace "com.VDGenerator.cep" совпадает с config.id в cep.config.ts.
 */
function _dispatchToUI(eventName, data) {
    if (!_ensurePlugPlug()) return;
    try {
        var eventObj = new CSXSEvent();
        eventObj.type = "com.VDGenerator.cep." + eventName;
        eventObj.data = JSON.stringify(data);
        eventObj.scope = "APPLICATION";
        eventObj.appId = "ILST";
        eventObj.extensionId = "com.VDGenerator.cep";
        eventObj.dispatch();
    } catch (e) {
        // Молча игнорируем — события не критичны для генерации.
    }
}

function _notifyProgress(current, total) {
    var percent = total > 0 ? Math.round((current / total) * 100) : 0;
    _dispatchToUI("generationProgress", {
        current: current,
        total: total,
        percent: percent,
    });
}

function _notifyError(message, line, row) {
    var data = { message: String(message) };
    if (line !== undefined) data.line = line;
    if (row !== undefined) data.row = row;
    _dispatchToUI("generationError", data);
}

function _notifyComplete(count, pages) {
    _dispatchToUI("generationComplete", { count: count, pages: pages });
}

// ---------- Утилиты (ES3, без Array.prototype.forEach / Object.keys) ----------
function _getObjectKeys(obj) {
    var keys = [];
    for (var key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            keys.push(key);
        }
    }
    return keys;
}

function _findInGroup(groupObj, targetTypename) {
    var children = groupObj.pageItems;
    for (var i = 0; i < children.length; i++) {
        var item = children[i];
        if (item.typename === targetTypename) {
            return item;
        }
    }
    return null;
}

// Безопасный escape строк для JSON внутри evalScript.
function _escapeForJsx(str) {
    return String(str)
        .replace(/\\/g, "\\\\")
        .replace(/"/g, '\\"')
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r");
}

// =============================================================================
//  Существующие функции работы с выделением и VDP-объектами (без изменений)
// =============================================================================

function getActiveFrame() {
    var doc = app.activeDocument;
    var selection = doc.selection;

    if (selection.length === 0) {
        return "Ничего не выделено";
    }

    var data = [];
    for (var i = 0; i < selection.length; i++) {
        var item = selection[i];
        var info = {
            type: item.typename,
            name: item.name || "Без имени",
            width: Math.round(item.width),
            height: Math.round(item.height),
            visible: item.visible,
            opacity: item.opacity,
        };

        if (item.typename === "TextFrame") {
            info.content = item.contents;
        }

        if (item.typename === "PathItem" && item.filled) {
            if (item.fillColor.typename === "RGBColor") {
                info.color = [item.fillColor.red, item.fillColor.green, item.fillColor.blue];
            } else if (item.fillColor.typename === "CMYKColor") {
                info.color = [item.fillColor.cyan, item.fillColor.magenta, item.fillColor.yellow, item.fillColor.black];
            }
        }

        data.push(info);
    }

    return JSON.stringify(data);
}

function selectObject(textContent) {
    try {
        var doc = app.activeDocument;
        var selection = doc.selection;
        if (selection.length === 0) return "Ошибка: ничего не выделено";

        var data = JSON.parse(textContent);
        var originalObj = selection[0];

        var targetGroup = doc.groupItems.add();
        targetGroup.name = "VDP_" + data.newName;

        var bgCopy = originalObj.duplicate(targetGroup, ElementPlacement.PLACEATBEGINNING);
        var targetWidth = bgCopy.width * 0.5;
        var targetHeight = bgCopy.height * 0.5;
        var newColor = new RGBColor();
        newColor.red = 61;
        newColor.green = 61;
        newColor.blue = 61;

        bgCopy.filled = true;
        bgCopy.fillColor = newColor;

        var bounds = bgCopy.visibleBounds;
        var centerX = bounds[0] + (Math.abs(bounds[2] - bounds[0]) / 2);
        var centerY = bounds[1] - (Math.abs(bounds[1] - bounds[3]) / 2);

        var pointText = targetGroup.textFrames.add();
        pointText.contents = data.newName;
        pointText.name = "LABEL_" + data.newName;
        var charAttribs = pointText.textRange.characterAttributes;
        charAttribs.size = 14;

        var textColor = new RGBColor();
        textColor.red = 230;
        textColor.green = 230;
        textColor.blue = 230;
        charAttribs.fillColor = textColor;

        pointText.textRange.paragraphAttributes.justification = Justification.CENTER;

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
        centerX = bounds[0] + (Math.abs(bounds[2] - bounds[0]) / 2);
        pointText.position = [centerX, pointText.position[1]];

        pointText.textRange.characterAttributes.horizontalScale = newScaleX;
        pointText.textRange.characterAttributes.verticalScale = newScaleY;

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
        return "";
    }
}

function getVDPItemsList() {
    try {
        var doc = app.activeDocument;
        var allItems = doc.layers[0].pageItems;
        var vdpList = [];

        for (var i = 0; i < allItems.length; i++) {
            var item = allItems[i];
            if (item.typename === "GroupItem" && item.name.indexOf("VDP_") === 0) {
                vdpList.push(item.name);
            }
        }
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

        var vdpItemsElements = [];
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

        var pdfOptions = new PDFSaveOptions();
        pdfOptions.preserveEditability = false;
        pdfOptions.optimization = true;
        pdfOptions.compressionType = 2;

        var bgFile = new File(tempPath);
        doc.saveAs(bgFile, pdfOptions);

        for (var d = allItems.length - 1; d >= vdpItemsElements.length; d--) {
            try {
                if (allItems[d].hidden === false) {
                    allItems[d].remove();
                }
            } catch (e) {
                // Уже удалён
            }
        }

        var placedBg = doc.placedItems.add();
        placedBg.file = bgFile;

        var ab = doc.artboards[0];
        placedBg.position = [ab.artboardRect[0], ab.artboardRect[1]];

        placedBg.zOrder(ZOrderMethod.SENDTOBACK);
        placedBg.locked = true;

        for (var s = 0; s < vdpItemsElements.length; s++) {
            vdpItemsElements[s].locked = false;
            vdpItemsElements[s].hidden = false;
        }

        return "Экспортировано. Ссылка на фон добавлена.";
    } catch (e) {
        return "JSX Error: " + e.message + " (Line: " + e.line + ")";
    }
}

// =============================================================================
//  Ядро генерации тиража (Этапы 1+2)
// =============================================================================

/**
 * Подстановка данных одной строки в VDP-группы документа + placement штрихкодов.
 *
 * @param row          объект { columnName: value } для одной строки датасета
 * @param barcodesMap  объект { columnName: filePath } подготовленных SVG-штрихкодов
 */
function _applyRowToDocument(row, barcodesMap) {
    var doc = app.activeDocument;
    var allItems = doc.layers[0].pageItems;
    var columnNames = _getObjectKeys(row);

    for (var c = 0; c < columnNames.length; c++) {
        var columnName = columnNames[c];
        var value = row[columnName];
        var barcodeFile = barcodesMap ? barcodesMap[columnName] : null;

        for (var j = allItems.length - 1; j > -1; j--) {
            var item = allItems[j];
            if (item.name !== "VDP_" + columnName) continue;
            if (item.locked) continue;

            var titleText = _findInGroup(item, "TextFrame");
            var bgShape = _findInGroup(item, "PathItem");

            // Текстовая подстановка (для типа "number" и текстовых колонок).
            if (titleText) {
                titleText.contents = value;
            }

            // Placement штрихкода: если для колонки подготовлен SVG-файл,
            // удаляем старый фон-фигуру и размещаем штрихкод через placedItems.
            if (barcodeFile) {
                if (bgShape) bgShape.remove();

                var placed = doc.placedItems.add();
                placed.file = new File(barcodeFile);

                // Вписываем штрихкод в границы группы (по bgShape не получится — удалён,
                // используем видимые границы самой группы).
                var bounds = item.visibleBounds;
                var groupW = Math.abs(bounds[2] - bounds[0]);
                var groupH = Math.abs(bounds[1] - bounds[3]);

                // Сохраняем пропорции штрихкода (native width/height у placed).
                var natW = placed.width;
                var natH = placed.height;
                var scale = Math.min(groupW / natW, groupH / natH) * 100;
                placed.resize(scale, scale);

                // Центрируем внутри группы.
                var placedW = placed.width;
                var placedH = placed.height;
                var left = bounds[0] + (groupW - placedW) / 2;
                var top = bounds[1] - (groupH - placedH) / 2;
                placed.position = [left, top];
                placed.zOrder(ZOrderMethod.SENDTOBACK);
            } else if (bgShape) {
                // Без штрихкода — удаляем фон-заглушку как раньше.
                bgShape.remove();
            }
        }
    }

    // Снимаем блокировку, выставленную предыдущей версией drawData.
    for (var p = 0; p < allItems.length; p++) {
        if (allItems[p].locked) {
            allItems[p].locked = false;
        }
    }
}

/**
 * Создаёт snapshot строк документа для отката при ошибке (Этап 5).
 * Возвращает массив { name, contents } всех VDP-групп (минимальный snapshot текста).
 */
function _snapshotVdpText() {
    var doc = app.activeDocument;
    var allItems = doc.layers[0].pageItems;
    var snapshot = [];
    for (var i = 0; i < allItems.length; i++) {
        var item = allItems[i];
        if (item.typename !== "GroupItem") continue;
        if (item.name.indexOf("VDP_") !== 0) continue;
        var tf = _findInGroup(item, "TextFrame");
        snapshot.push({
            name: item.name,
            contents: tf ? tf.contents : "",
        });
    }
    return snapshot;
}

/**
 * Восстанавливает текст VDP-групп из snapshot (откат при ошибке).
 */
function _restoreVdpText(snapshot) {
    var doc = app.activeDocument;
    var allItems = doc.layers[0].pageItems;
    for (var s = 0; s < snapshot.length; s++) {
        var entry = snapshot[s];
        for (var i = 0; i < allItems.length; i++) {
            if (allItems[i].name === entry.name) {
                var tf = _findInGroup(allItems[i], "TextFrame");
                if (tf) tf.contents = entry.contents;
            }
        }
    }
}

/**
 * ГЛАВНАЯ функция генерации тиража. Весь цикл по строкам выполняется ВНУТРИ Illustrator.
 *
 * @param rowsJson     JSON-строка: массив строк датасета [{ col: value }, ...]
 * @param optionsJson  JSON-строка: { tempPath, pageNames, barcodes, pdf }
 *                     barcodes: массив { columnName, value, filePath } (подготовленные SVG)
 * @returns строка "OK: N" или "ERROR: ..." (а также CSEvent-уведомления)
 */
function generateBatch(rowsJson, optionsJson) {
    var snapshot = null;
    try {
        var rows = JSON.parse(rowsJson);
        var options = JSON.parse(optionsJson);
        var tempPath = options.tempPath;
        var pageNames = options.pageNames;
        var total = rows.length;

        if (total === 0) {
            _notifyError("Нет данных для генерации (пустой датасет)");
            return "ERROR: empty dataset";
        }

        var doc = app.activeDocument;

        // Snapshot для отката при ошибке (Этап 5).
        snapshot = _snapshotVdpText();

        // Кэш placement: columnName → filePath (последнее значение для колонки).
        // Полный per-row mapping не нужен — на каждой итерации rebuild barcodesMap из barcodes[rowIndex].
        var barcodesByRow = options.barcodes; // [{ columnName, value, filePath }] выровнен по строкам

        var generatedPages = [];

        for (var i = 0; i < total; i++) {
            var row = rows[i];

            // Формируем map колонка→файл для текущей строки.
            var barcodesMap = null;
            if (barcodesByRow && barcodesByRow[i]) {
                barcodesMap = {};
                var rowBarcodes = barcodesByRow[i];
                for (var b = 0; b < rowBarcodes.length; b++) {
                    barcodesMap[rowBarcodes[b].columnName] = rowBarcodes[b].filePath;
                }
            }

            _applyRowToDocument(row, barcodesMap);

            // Экспорт текущего состояния документа как страницы PDF.
            var pageName = pageNames[i] || String(i + 1);
            var pdfFile = new File(tempPath + "/" + pageName);

            var pdfOptions = new PDFSaveOptions();
            pdfOptions.preserveEditability = options.pdf ? options.pdf.preserveEditability : false;
            pdfOptions.optimization = options.pdf ? options.pdf.optimization : true;
            pdfOptions.compressionType = options.pdf ? options.pdf.compressionType : 2;

            doc.saveAs(pdfFile, pdfOptions);
            generatedPages.push(pageName);

            // Прогресс в UI.
            _notifyProgress(i + 1, total);

            // Даём Illustrator обработать события (важно для отрисовки UI-прогресса).
            if (app.updateDraw !== undefined) {
                app.updateDraw();
            }
        }

        _notifyComplete(generatedPages.length, generatedPages);
        return "OK: " + generatedPages.length;
    } catch (e) {
        // Откат к исходному состоянию (Этап 5).
        if (snapshot) {
            try {
                _restoreVdpText(snapshot);
            } catch (restoreErr) {
                // не критично
            }
        }
        _notifyError(e.message, e.line);
        return "ERROR: " + e.message;
    }
}

// Обратная совместимость: старая функция drawData оставлена для небатчевого режима.
function drawData(data) {
    try {
        if (!data || typeof data !== "string") {
            return "Ошибка: data должна быть JSON строкой";
        }
        var rowData = JSON.parse(data);
        var doc = app.activeDocument;
        if (!rowData || !doc) return;

        var allItems = doc.layers[0].pageItems;
        for (var i = 0; i < rowData.length; i++) {
            var column = rowData[i];
            var columnNames = _getObjectKeys(column);
            var index = 0;
            for (var j = allItems.length - 1; j > -1; j--) {
                var item = allItems[j];
                if (!item.locked && item.name === "VDP_" + columnNames[0]) {
                    var titleText = _findInGroup(item, "TextFrame");
                    var bgShape = _findInGroup(item, "PathItem");
                    if (titleText) {
                        titleText.contents = column[columnNames[0]][index];
                        var charAttribs = titleText.textRange.characterAttributes;
                        var textColor = new RGBColor();
                        textColor.red = 0;
                        textColor.green = 0;
                        textColor.blue = 0;
                        charAttribs.fillColor = textColor;
                    }
                    if (bgShape) {
                        bgShape.remove();
                    }
                    index++;
                    item.locked = true;
                }
            }
        }
        for (var p = 0; p < allItems.length; p++) {
            if (allItems[p].locked) {
                allItems[p].locked = false;
            }
        }
    } catch (error) {
        alert(error);
    }
}
