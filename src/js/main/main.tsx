import { BarcodeType, GenerateCode, generateCode, Rotate } from "@/js/lib/utils/genCode";
import { CornerLeftUp, CornerRightUp } from 'lucide-react';
import Papa from "papaparse";
import type { ChangeEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { ColumnItem } from "../components/ColumnItem";
import CustomSelect from "../components/CustomSelect/CustomSelect";
import "./main.css";
import { normaliseDB } from "../lib/utils/normaliseDB";
import { range } from "../lib/utils/range";
import { useCSInterface } from "../store/useCSInterface";
import { ProgressBar } from "../components/ProgressBar";
import { useProgressStore } from "../store/useProgress";
import { useGeneration } from "../hooks/useGeneration";

type Row = {
  [key: string]: string
}

type Column = {
  name: string
  data: string[]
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
  const firstRender = useRef(false);
  const downloadFileRef = useRef<HTMLInputElement|null>(null);
  const [downloadDb, setDownloadDb] = useState<Row[]|null>(null);
  const [dataBase, setDataBase] = useState<Map<string, string[]>>(new Map);
  const [codePreview, setCodePreview] = useState<string>('');
  const [settings, setSettings] = useState<GenerateCode>(init());
  const [includetext, setIncludetext] = useState(settings.includetext);
  const [typeCode, setTypeCode] = useState<BarcodeType>(settings.type);
  const [rotate, setRotate] = useState(settings.rotate);
  const [isTransporent, setIsTransparent] = useState(settings.transparent);
  const [bgColor, setBgColor] = useState(settings.backgroundcolor);
  const [color, setColor] = useState(settings.color);
  const [fontSize, setFontSize] = useState<number>(settings.fontSize as number);
  const [clearClick, setClearClick] = useState(false);
  const [newColumn, setNewColumn] = useState<Column | null>(null);
  const saveDataBase = useCSInterface((state)=>state.saveDataBase);
  const saveTemplate = useCSInterface((state)=>state.saveBgTemplate);
  const bgpath = useCSInterface((state)=>state.bgpath);
  const initCS = useCSInterface((state) => state.init);
  const tempFolderPath = useCSInterface((state) => state.tempFolderPath);
  const savePdf = useCSInterface((state) => state.savePdf);
  const setProgress = useProgressStore((state) => state.setProgress);
  const setGenerating = useProgressStore((state) => state.setGenerating);
  const [optimizeMode, setOptimizeMode] = useState<"native" | "ghostscript">(() => {
    try {
      const saved = localStorage.getItem('vdp_optimizeMode');
      return saved === "ghostscript" ? "ghostscript" : "native";
    } catch {
      return "native";
    }
  });
  const {generation, previewFirst, isGenerate, setIsGenerate} = useGeneration(dataBase, settings, optimizeMode);
  useEffect(() => {
  if(firstRender.current) return;
    initCS();
    firstRender.current = true;
  }, [initCS])

  useEffect(()=>{
    if(!isGenerate) return;
    setGenerating(true);
    setProgress(0);
    generation();
  }, [isGenerate])

  // Сохраняем режим оптимизации (настройка проекта тиража).
  useEffect(() => {
    try {
      localStorage.setItem('vdp_optimizeMode', optimizeMode);
    } catch {
      // localStorage может быть недоступен
    }
  }, [optimizeMode])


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
    setDataBase(new Map(dataBase).set(newColumn.name, newColumn.data));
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
            return (
              <ColumnItem column={column}/>
          )
          }): <p className="noDb">no database</p>}
        </ul>
        <div className="buttonBlock">
          <input ref={downloadFileRef} type="file" onChange={handleFileUpload} style={{display: 'none'}} />
          <button type="button" onClick={()=>{setClearClick(true)}}>Очистить БД</button>
          <button type="button" onClick={heandButtonDwClick}>Загрузить БД</button>
          <button type="button" onClick={()=>saveDataBase(dataBase)}>Сохранить БД</button>
        </div>
      </section>
      <section className="settingsSection">
        <div className="settingsBlock">
          <div className="settingsBlockItem selectBlock">
            <label className="label">Выбрать тип данных:</label>
            <CustomSelect type="code" value={typeCode} onChange={handleSelectChange}/>
          </div>
          <div className="settingsBlockItem textVisibleBlock">
            <label className="label" htmlFor="textVisible">Отображать текст ШК:</label>
            <input type="checkbox" id="textVisible" disabled={typeCode === 'number' || typeCode === 'datamatrix'} checked={includetext} onChange={(e)=>setIncludetext(e.target.checked)} />
          </div>
          <div className="settingsBlockItem selectFontSize">
            <label className="label">Размер текста:</label>
            {typeCode === 'number'? 
            <CustomSelect type='textXl' value={fontSize} onChange={setFontSize}/>
            :
            <CustomSelect type='text' value={fontSize} onChange={setFontSize}/>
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
      <div className="optimizeBlock">
        <label className="label" htmlFor="optimizeMode">Оптимизировать для тиража:</label>
        <select
          id="optimizeMode"
          value={optimizeMode}
          onChange={(e) => setOptimizeMode(e.target.value as "native" | "ghostscript")}
        >
          <option value="native">Нативно (до ~500)</option>
          <option value="ghostscript">Ghostscript (1000+, сжатие)</option>
        </select>
      </div>
      <ProgressBar />
      <div className="generateBlock">
        <button onClick={previewFirst} className="" disabled={isGenerate}>
          Превью
        </button>
        <button onClick={()=>{if(!isGenerate) setIsGenerate(true)}} className="" disabled={isGenerate}>
          { isGenerate? <span className="">ПОДОЖДИТЕ</span>
            : "ГЕНЕРИРОВАТЬ"
          }
        </button>
      </div>
        {/* <button onClick={()=>{savePdf(tempFolderPath, 'test.pdf')}}>savepdf</button> */}
    </main>
  );
};
