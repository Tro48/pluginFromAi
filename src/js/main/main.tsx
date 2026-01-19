import { BarcodeType, GenerateCode, generateCode, Rotate } from "@/js/lib/utils/genCode";
import { CornerLeftUp, CornerRightUp } from 'lucide-react';
import type { ChangeEvent } from "react";
import { useEffect, useState } from "react";
import "./main.css";
import CustomSelect from "../components/CustomSelect/CustomSelect";

const baseSettings: GenerateCode = {
  rotate: "N",
    value: "0",
    type: "number",
    includetext: false,
    backgroundcolor: '#2c2c2c',
    color: "#000000",
    transparent: true,
    fontSize: 12,
    width: 100,
    height: 100
}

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
  let settings
  try {
    const settingsJson = localStorage.getItem('settingsCode');
    settings = settingsJson? JSON.parse(settingsJson) : baseSettings;
  } catch {
    localStorage.setItem('settingsCode', JSON.stringify(baseSettings));
    const settingsJson = localStorage.getItem('settingsCode');
    settings = settingsJson? JSON.parse(settingsJson) : baseSettings;
  }
  return settings
}

export const App = () => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [db, setDb] = useState<string[][]>([]);
  const [codePreview, setCodePreview] = useState<string>('');
  const [settings, setSettings] = useState<GenerateCode>(init());
  const [includetext, setIncludetext] = useState(settings.includetext);
  const [typeCode, setTypeCode] = useState<BarcodeType>(settings.type);
  const [rotate, setRotate] = useState(settings.rotate);
  const [isTransporent, setIsTransparent] = useState(settings.transparent);
  const [bgColor, setBgColor] = useState(settings.backgroundcolor);
  const [color, setColor] = useState(settings.color);
  const [fontSize, setFontSize] = useState<number>(settings.fontSize as number);
  const [isGenerate, setIsGenerate] = useState(false);

  const codeTypesList = [
    {value: 'number', label:'Текст или числа'},
    {value: 'datamatrix', label:'Datamatrix'},
    {value: 'ean8', label:'Ean-8'},
    {value: 'ean13', label:'Ean-13'},
    {value: 'code128', label:'Ean-128'},
  ]
  const textSizeList = [
    {value: 8, label:'8px'},
    {value: 12, label:'12px'},
    {value: 14, label:'14px'},
    {value: 16, label:'16px'},
    {value: 18, label:'18px'},
    {value: 24, label:'24px'},
  ]
  const textSizeListXl = [
    {value: 16, label:'16px'},
    {value: 24, label:'24px'},
    {value: 28, label:'28px'},
    {value: 32, label:'32px'},
    {value: 36, label:'36px'},
    {value: 48, label:'48px'},
  ]

  const handleSelectChange = (value:BarcodeType):void => {
    const actualFontSize = init()
    if(value !== 'number' && actualFontSize.fontSize > 24) {
      setFontSize(24)
    }
    setTypeCode(value);
  }
  const handlePushButtonLeft = () => {
    setRotate(getRotate('left', init().rotate))
  }
  const handlePushButtonRight = () => {
    setRotate(getRotate('Right', init().rotate))
  }

  const handleColorChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setColor(event.target.value);
  };

  const handleBgColorChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setBgColor(event.target.value);
  };
  // const [mapping, setMapping] = useState({}); // { "VDP_QR": "Column_Name" }
  // const [codeList, setCodeList] = useState<string[]>([]);
  // const csInterface = new CSInterface();
  // const fs = window.require('fs');
  // const path = window.require('path');

  // 1. Загрузка базы данных
  // const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
  //   if (e.target.files === null) return;
  //   const file = e.target.files[0];
  //   Papa.parse(file, {
  //     header: false,
  //     skipFirstNLines: 1,
  //     complete: (res: Papa.ParseResult<string[]>) => {
  //       const data = res?.data;
  //       setDb(data);
  //     },
  //   });
  //   console.log(db);
  // };
  // 2. Привязка выделенного фрейма к колонке
  // const bindFrame = (colName:string) => {
  //     const frameName = `VDP_${colName}`;
  //     csInterface.evalScript(`app.selection[0].name = "${frameName}"`);
  //     setMapping({ ...mapping, [frameName]: colName });
  // };

  // 3. Главный процесс
  // const startGeneration = async () => {
  //   const tempDir = path.join(window.process.env.TEMP || '/tmp', 'ai_svg_vdp');
  //   if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir);

  //   for (let i = 0; i < db.length; i++) {
  //     const row = db[i];
  //     row.forEach((data) => {
  //       const svgString = generateCode({
  //         rotate: "N",
  //         value: data,
  //         type: "datamatrix",
  //         includetext: false,
  //         backgroundcolor: "#ffffff",
  //       });
  //       setCodeList((prev) => [...prev, svgString]);
  //     });

  //     const itemsToProcess = [];

  //     for (const frameName in mapping) {
  //         const colName = mapping[frameName as keyof typeof mapping];
  //         const value = row[colName];

  //         // --- ВАША ФУНКЦИЯ ГЕНЕРАЦИИ SVG ---
  //         // Должна возвращать строку: <svg>...</svg>
  //         const svgString = generateCode({rotate: 'N', value, type: 'qrcode', includetext: false, backgroundcolor: '#ffffff'});
  //         const filePath = path.join(tempDir, `qr_${i}_${frameName}.svg`).replace(/\\/g, '/');
  //         fs.writeFileSync(filePath, svgString);

  //         itemsToProcess.push({ frameName, filePath });
  //     }

  //     // Отправляем данные строки в Illustrator
  //     const params = JSON.stringify({ index: i, items: itemsToProcess });
  //     await new Promise(resolve => {
  //         csInterface.evalScript(`processRow('${params}')`, resolve);
  //     });
  //   }

  //   // Финальное сохранение
  //   // csInterface.evalScript(`saveFinalPDF("/C/Output/Result_2026.pdf")`);
  // };

  useEffect(() => {
      const delayDebounceFn = setTimeout(() => {
          localStorage.setItem('settingsCode', JSON.stringify({...settings, value: getDefValue(typeCode),
         type: typeCode, includetext, rotate, backgroundcolor: isTransporent? null : bgColor, color, transparent:isTransporent, fontSize}));
         setSettings(init());
        }, 100);
    
        return () => clearTimeout(delayDebounceFn);
  },[typeCode, includetext, rotate, isTransporent, color, bgColor, fontSize])

    useEffect(() => {
    if(!settings) return;
    setCodePreview(generateCode({...settings, width: 50, height: 50}))
  }, [settings]);

  return (
    <main className="main">
      <section className="bdSection">
        <form className="bdForm" action="">
          <div className="inputBlock">
            <div className="inputContainer">
              <label htmlFor="name">
                Имя поля: 
              </label>
              <input id="name" type="text" placeholder="столбец-1"/>
            </div>
            <div className="inputContainer">
              <label htmlFor="firstDate">
                Первая запись:
              </label>
              <input id="firstDate" type="text" placeholder="1" />
            </div>
            <div className="inputContainer">
              <label htmlFor="lastDate">
                Последняя запись: 
              </label>
              <input id="lastDate" type="text" placeholder="100"/>
            </div>
          </div>
          <button type="submit">Добавить поле</button>
        </form>
        <ul className="dbList">
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem dbItem-active">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
          <li className="dbItem">
            <p className="dbHeader">имя поля</p>
            <p className="dbValue">1...100</p>
          </li>
        </ul>
        <div className="buttonBlock">
          <button>Очистить БД</button>
          <button>Загрузить БД</button>
          <button>Сохранить БД</button>
        </div>
      </section>
      <section className="settingsSection">
        <div className="settingsBlock">
          <div className="settingsBlockItem selectBlock">
            <label className="label">Выбрать тип данных:</label>
            <CustomSelect options={codeTypesList} value={typeCode} onChange={handleSelectChange}/>
          </div>
          <div className="settingsBlockItem textVisibleBlock">
            <label className="label" htmlFor="textVisible">Отображать текст ШК:</label>
            <input type="checkbox" id="textVisible" disabled={typeCode === 'number' || typeCode === 'datamatrix'} checked={includetext} onChange={(e)=>setIncludetext(e.target.checked)} />
          </div>
          <div className="settingsBlockItem selectFontSize">
            <label className="label">Размер текста:</label>
            {typeCode === 'number'? 
            <CustomSelect options={textSizeListXl} value={fontSize} onChange={setFontSize}/>
            :
            <CustomSelect options={textSizeList} value={fontSize} onChange={setFontSize}/>
            }
            
          </div>
          <div className="settingsBlockItem codeColorGrupp">
            <label className="label" htmlFor="color">Цвет кода:</label>
            <div className="colorInputGrup">
              <input className="colorInput" id="color" type="color" value={color} onChange={handleColorChange}/>
              <p>{color}</p>
            </div>
          </div>
          <div className="settingsBlockItem transparentCheckBlock">
            <label className="label" htmlFor="transparent">Прозрачный фон:</label>
            <input type="checkbox" id="transparent"  checked={isTransporent} onChange={(e)=>setIsTransparent(e.target.checked as boolean)} />
          </div>
          <div className="settingsBlockItem codeColorGrupp">
            <label className="label" htmlFor={'bgColor'}>Цвет фона:</label>
            <div className="colorInputGrup">
              <input className="colorInput" id="bgColor" disabled={isTransporent} value={bgColor? bgColor : '#c2c2c2'} onChange={handleBgColorChange} type="color" />
              <p>{bgColor? bgColor : 'Прозрачный'}</p>
            </div>
          </div>
        </div>
        <div className="settingsBlock">
          <div className="previewBlock" dangerouslySetInnerHTML={{ __html: codePreview }}/>
          <div className="codePositionBtGrup">
            <button onClick={handlePushButtonLeft}>
              <CornerLeftUp/>
            </button>
            <button onClick={handlePushButtonRight}>
              <CornerRightUp/>
            </button>
          </div>
        </div>
      </section>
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
      <button onClick={()=>{setIsGenerate(!isGenerate)}} className="">
        { isGenerate? <span className="">ПОДОЖДИТЕ</span>
          : "ГЕНЕРИРОВАТЬ"
        }
        </button>
            {/* <ul style={{display: 'grid', gridTemplateColumns:`1fr 1fr 1fr 1fr 1fr`, gap: '10px', padding: '40px'}}>
                {codeList.map((code, index) => (
                    <li key={index} ><div dangerouslySetInnerHTML={{ __html: code }} /></li>
                ))}
            </ul> */}
    </main>
  );
};
