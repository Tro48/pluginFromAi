import Papa from "papaparse";
import type { ChangeEvent } from "react";
import { useEffect, useState } from "react";
import { generateCode } from "../lib/utils/genCode";
import "./main.scss";

export const App = () => {
  const [db, setDb] = useState<string[][]>([]);
  // const [mapping, setMapping] = useState({}); // { "VDP_QR": "Column_Name" }
  const [codeList, setCodeList] = useState<string[]>([]);
  // const csInterface = new CSInterface();
  // const fs = window.require('fs');
  // const path = window.require('path');

  // 1. Загрузка базы данных
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files === null) return;
    const file = e.target.files[0];
    Papa.parse(file, {
      header: false,
      skipFirstNLines: 1,
      complete: (res: Papa.ParseResult<string[]>) => {
        const data = res?.data;
        setDb(data);
      },
    });
    console.log(db);
  };
  // 2. Привязка выделенного фрейма к колонке
  // const bindFrame = (colName:string) => {
  //     const frameName = `VDP_${colName}`;
  //     csInterface.evalScript(`app.selection[0].name = "${frameName}"`);
  //     setMapping({ ...mapping, [frameName]: colName });
  // };

  // 3. Главный процесс
  const startGeneration = async () => {
    // const tempDir = path.join(window.process.env.TEMP || '/tmp', 'ai_svg_vdp');
    // if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

    for (let i = 0; i < db.length; i++) {
      const row = db[i];
      row.forEach((data) => {
        const svgString = generateCode({
          rotate: "N",
          value: data,
          type: "datamatrix",
          includetext: false,
          backgroundcolor: "#ffffff",
        });
        setCodeList((prev) => [...prev, svgString]);
      });

      // const itemsToProcess = [];

      // for (const frameName in mapping) {
      //     const colName = mapping[frameName as keyof typeof mapping];
      //     const value = row[colName];

      //     // --- ВАША ФУНКЦИЯ ГЕНЕРАЦИИ SVG ---
      //     // Должна возвращать строку: <svg>...</svg>
      //     const svgString = generateCode({rotate: 'N', value, type: 'qrcode', includetext: false, backgroundcolor: '#ffffff'});
      //     const filePath = path.join(tempDir, `qr_${i}_${frameName}.svg`).replace(/\\/g, '/');
      //     fs.writeFileSync(filePath, svgString);

      //     itemsToProcess.push({ frameName, filePath });
      // }

      // Отправляем данные строки в Illustrator
      // const params = JSON.stringify({ index: i, items: itemsToProcess });
      // await new Promise(resolve => {
      //     csInterface.evalScript(`processRow('${params}')`, resolve);
      // });
    }

    // Финальное сохранение
    // csInterface.evalScript(`saveFinalPDF("/C/Output/Result_2026.pdf")`);
  };
  useEffect(() => {
    console.log("db", db);
  }, [db]);

  return (
    <div className="main">
      <h1 className="header">VDGenerator</h1>
      <section className="sectionSettings">
        <h3 className="sectionHeader"> настройки</h3>
        <div className="sectionData"></div>
      </section>
      <section className="sectionDB">
        <h3 className="sectionHeader"> база данных</h3>
        <div className="sectionData"></div>
      </section>
      <section className="sectionGenerate"></section>
      {/* <input type="file" onChange={handleFileUpload} /> */}
      {/* {db.length > 0 && Object.keys(db[0]).map(col => (
                <button key={col} onClick={() => bindFrame(col)}>Привязать {col}</button>
            ))} */}
      {/* <button onClick={startGeneration} style={{ marginTop: 20 }}>ГЕНЕРИРОВАТЬ</button>
            <ul style={{display: 'grid', gridTemplateColumns:`1fr 1fr 1fr 1fr 1fr`, gap: '10px', padding: '40px'}}>
                {codeList.map((code, index) => (
                    <li key={index} ><div dangerouslySetInnerHTML={{ __html: code }} /></li>
                ))}
            </ul> */}
    </div>
  );
};
