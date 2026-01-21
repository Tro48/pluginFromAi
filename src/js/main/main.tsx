import { BarcodeType, GenerateCode, generateCode, Rotate } from "@/js/lib/utils/genCode";
import { CornerLeftUp, CornerRightUp } from 'lucide-react';
import Papa from "papaparse";
import type { ChangeEvent } from "react";
import { useEffect, useRef, useState } from "react";
import CustomSelect from "../components/CustomSelect/CustomSelect";
import "./main.css";
import CSInterface from "../lib/cep/csinterface";

type DataBase = Map<string, string[]>;
type Row = {
  [key: string]: string
}

type Column = {
  name: string
  data: string[]
}

function range(start: number, end: number): string[] {
  start = Math.floor(start);
  end = Math.floor(end);

  if (isNaN(start) || isNaN(end)) {
    throw new Error('Аргументы должны быть числами');
  }

  const result: string[] = [];
  for (let i = start; i <= end; i++) {
    result.push(`${i}`);
  }
  return result;
}

const saveCsvData = (db:DataBase) => {
  const csInterface = new CSInterface();
  const fs = window.require('fs');
  const headers = Array.from(db.keys());
  const csvData: Record<string, string>[] = [];
  const maxRows = Math.max(...Array.from(db.values()).map(arr => arr.length));
  for (let rowIndex = 0; rowIndex < maxRows; rowIndex++) {
    const row: Record<string, string> = {};
    for (const header of headers) {
      const columnValues = db.get(header);
      if(!columnValues?.[rowIndex]) return
      row[header] = columnValues?.[rowIndex] ?? '';
    }
    csvData.push(row);
  }
    const csv = Papa.unparse(csvData, {
    header: true,
    delimiter: ';',
    quotes: false,
    })

    csInterface.evalScript('File.saveDialog("Сохранить Базу Данных", "*.csv").fsName', (filePath)=>{
      if (filePath && filePath !== 'null') {
        try {
          fs.writeFileSync(filePath, csv, 'utf8');
          alert(`Файл сохранен в ${filePath}`);
        } catch (error) {
          alert(`Ошибка записи: ${error.message}`)
        }
      }
    })

}

const normaliseDB = (dataBase:Row[]):DataBase => {
  const normDB = new Map();
  dataBase.forEach((row) => {
    Object.keys(row).forEach((key)=> {
      const value = row[key];
      if (!normDB.has(key)) {
        const data:string[] = [];
        data.push(value)
        normDB.set(key, data);
      } else {
        if (value) {
          const data:string[] = normDB.get(key);
          data.push(value)
          normDB.set(key, data)
        }
      }
    })
  })
  return normDB
}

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
  const downloadFileRef = useRef<HTMLInputElement|null>(null);
  const [downloadDb, setDownloadDb] = useState<Row[]|null>(null);
  const [dataBase, setDataBase] = useState<DataBase>(new Map);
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
  const [dbItemClick, setDbItemClick] = useState(false);
  const [clearClick, setClearClick] = useState(false);
  const [newColumn, setNewColumn] = useState<Column | null>(null);

  const heandButtonDwClick = () => {
    downloadFileRef.current?.click();
  }

  const addNewColumnDb = (formData) => {
    const columnName:string = formData.get("name")
    if (!columnName) return
    setNewColumn({
      name: columnName,
      data: range(formData.get("firstdata"), formData.get("lastdata"))
    })
  }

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
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files === null || downloadFileRef.current === null) return;
    const fileInput = downloadFileRef.current
    const file = e.target.files[0];
    Papa.parse(file, {
      header: true,
      skipFirstNLines: 0,
      complete: (res: Papa.ParseResult<Row>) => {
        const data = res?.data;
        setDownloadDb(data);
        fileInput.value = ''
      },
    });
  };
  // 2. Привязка выделенного фрейма к колонке
  // const bindFrame = (colName:string) => {
  //     const frameName = `VDP_${colName}`;
  //     csInterface.evalScript(`app.selection[0].name = "${frameName}"`);
  //     setMapping({ ...mapping, [frameName]: colName });
  // };


  // const startGeneration = async () => {

  //   for (let i = 0; i < downloadDb.length; i++) {
  //     const row = downloadDb[i];
  //     console.log(row)
  //     // row.forEach((data) => {
  //     //   console.log(data)
  //     // });

  //     // const itemsToProcess = [];

  //     // for (const frameName in mapping) {
  //     //     const colName = mapping[frameName as keyof typeof mapping];
  //     //     const value = row[colName];
  //     // }

  //   }}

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
    setCodePreview(generateCode({...settings, width: (typeCode !== 'number' && typeCode !== 'datamatrix')? 100 : 50, height: 50}))
  }, [settings, typeCode]);

  useEffect(()=>{
    if(!downloadDb?.length) return
    setDataBase(new Map);
    setDataBase(normaliseDB(downloadDb))
  }, [downloadDb])

  useEffect(()=>{
    if (!clearClick) return;
    setDownloadDb(null);
    setDataBase(new Map);
    setClearClick(false);
  }, [clearClick])

  useEffect(() => {
    if(!newColumn) return
    setDataBase(dataBase.set(newColumn.name, newColumn.data))
    setNewColumn(null);
  }, [newColumn, dataBase])

  return (
    <main className="main">
      <section className="bdSection">
        <form className="bdForm" action={addNewColumnDb}>
          <div className="inputBlock">
            <div className="inputContainer">
              <label htmlFor="name">
                Имя поля: 
              </label>
              <input name="name" id="name" type="text" placeholder="столбец-1"/>
            </div>
            <div className="inputContainer">
              <label htmlFor="firstDate">
                Первая запись:
              </label>
              <input name="firstdata" id="firstDate" type="number" placeholder="1" />
            </div>
            <div className="inputContainer">
              <label htmlFor="lastDate">
                Последняя запись: 
              </label>
              <input name="lastdata" id="lastDate" type="number" placeholder="100"/>
            </div>
          </div>
          <button type="submit">Добавить поле</button>
        </form>
        <ul className="dbList">
          {dataBase ? Array.from(dataBase.entries()).map((column)=> {
            return (<li onClick={()=>setDbItemClick(!dbItemClick)} key={column[0]} className={`dbItem ${dbItemClick? 'dbItem-active': ''}`}>
            <p className="dbHeader">{column[0]}</p>
            <p className="dbValue">{`${column[1][0]}...${column[1][column[1].length -1]}`}</p>
          </li>)
          }): <p className="noDb">no database</p>}
        </ul>
        <div className="buttonBlock">
          <input ref={downloadFileRef} type="file" onChange={handleFileUpload} style={{display: 'none'}} />
          <button type="button" onClick={()=>{setClearClick(true)}}>Очистить БД</button>
          <button type="button" onClick={heandButtonDwClick}>Загрузить БД</button>
          <button type="button" onClick={()=>saveCsvData(dataBase)}>Сохранить БД</button>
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
