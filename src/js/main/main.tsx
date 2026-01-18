import { BarcodeType, GenerateCode, generateCode, Rotate } from "@/js/lib/utils/genCode";
import baseSettings from '@/settings.json';
import { CheckedState } from "@radix-ui/react-checkbox";
import { CornerLeftUp, CornerRightUp } from 'lucide-react';
import Papa from "papaparse";
import type { ChangeEvent } from "react";
import { useEffect, useState } from "react";
import { ButtonUI } from "../components/ui/ButtonUI/ButtonUI";
import { Checkbox } from "../components/ui/Checkbox/checkbox";
import { Label } from "../components/ui/Label/label";
import {
  NativeSelect,
  NativeSelectOption
} from "../components/ui/SelectUi/native-select";
import { Separator } from "../components/ui/SeparatorUI/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/TabsUI/Tabs";
import "./main.css";

const getDefValue = (type:BarcodeType):string=> {
  switch (true) {
    case type === 'number':
      return '1'
    case type === 'datamatrix':
      return 'datamatrix'
    case type === 'ean8':
      return '1234567'
    case type === 'ean13':
      return '111111111111'
    case type === 'code128':
      return 'fdgdfhdftg4354dfdf'
    default:
      return '123'
  }
}

const getRotate = (rotate : 'left' | 'Right', oldPosition: Rotate): Rotate => {
  const positionList: Rotate[] = ['N', 'L', 'I', 'R'];
  const index = positionList.indexOf(oldPosition);
  switch (true) {
    case index === 0 && rotate === 'left':
      return positionList[3]
    case index === 3 && rotate === 'Right':
      return positionList[0]
    case rotate === "Right":
      return positionList[index + 1]
    case rotate === "left":
      return positionList[index - 1]
    default:
      return 'N'
  }  
}

const init = ():GenerateCode => {
  const settingsJson = localStorage.getItem('settingsCode');
  if (settingsJson) {
    return JSON.parse(settingsJson);
  } else {
    localStorage.setItem('settingsCode', JSON.stringify(baseSettings));
    return baseSettings as GenerateCode;
  }
}

export const App = () => {
  const [db, setDb] = useState<string[][]>([]);
  const [codePreview, setCodePreview] = useState<string>('');
  const [includetext, setIncludetext] = useState(true);
  const [settings, setSettings] = useState<GenerateCode>(init());
  const [typeCode, setTypeCode] = useState<BarcodeType>(settings.type);
  const [rotate, setRotate] = useState(settings.rotate);
  const handleSelectChange = (event) => {
    setTypeCode(event.target.value);
  }
  const handlePushButtonLeft = () => {
    setRotate(getRotate('left', init().rotate))
  }
  const handlePushButtonRight = () => {
    setRotate(getRotate('Right', init().rotate))
  }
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
  useEffect(()=>{
      localStorage.setItem('settingsCode', JSON.stringify({...settings, value: getDefValue(typeCode), type: typeCode, includetext, rotate}));
      setSettings(init());
  },[typeCode, includetext, rotate])

    useEffect(() => {
    if(!settings) return;
    setCodePreview(generateCode({...settings, width: 50, height: 50}))
  }, [settings]);

  return (
    <div className="text-muted bg-foreground main">
      <h1 className="bg-card-foreground text-muted header">VDGenerator</h1>
      <Tabs defaultValue="settings" className="tabBlock gap-0">
        <TabsList className="tabList">
          <TabsTrigger value="settings" className="tabItem">Настройки</TabsTrigger>
          <TabsTrigger value="bd" className="tabItem">База Данных</TabsTrigger>
        </TabsList>
        <TabsContent value="settings" className="section sectionSettings">
          <div className="settingsBlock">
            <div className="flex selectBlock">
              <Label htmlFor="select">Выбрать тип данных:</Label>
              <NativeSelect id="select" value={typeCode} onChange={handleSelectChange}>
                <NativeSelectOption value="number" >Текст или числа</NativeSelectOption>
                <NativeSelectOption value="datamatrix" >Datamatrix</NativeSelectOption>
                <NativeSelectOption value="ean8" >Ean-8</NativeSelectOption>
                <NativeSelectOption value="ean13" >Ean-13</NativeSelectOption>
                <NativeSelectOption value="code128" >Ean-128</NativeSelectOption>
              </NativeSelect>
            </div>
            <div className="flex gap-2">
              <Label htmlFor="textVisible">Отображать текст ШК:</Label>
              <Checkbox id="textVisible" disabled={typeCode === 'number' || typeCode === 'datamatrix'} checked={includetext} onCheckedChange={(e)=>setIncludetext(e as CheckedState as boolean)} />
            </div>
          </div>
          <Separator orientation="vertical"/>
          <div className="settingsBlock">
            <div className="previewBlock" dangerouslySetInnerHTML={{ __html: codePreview }}/>
            <div className="codePositionBtGrup">
              <ButtonUI onClick={handlePushButtonLeft} variant={'outline'}>
                <CornerLeftUp/>
              </ButtonUI>
              <ButtonUI onClick={handlePushButtonRight} variant={'outline'}>
                <CornerRightUp/>
              </ButtonUI>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="bd"  className="section">
          bd
        </TabsContent>
      </Tabs>
      {/* <section className="section">
        <h3 className=""> настройки</h3>
        <div className="">
          <ButtonUI variant={'link'}>fgfdgdf</ButtonUI>
        </div>
      </section>
      <section className="section">
        <h3 className=""> база данных</h3>
        <div className=""></div>
      </section>
      <section className=""></section> */}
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
