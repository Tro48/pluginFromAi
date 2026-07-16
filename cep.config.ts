import { CEP_Config } from "vite-cep-plugin";
import { version } from "./package.json";

const config: CEP_Config = {
  version,
  id: "com.VDGenerator.cep", 
  displayName: "VDGenerator", 
  symlink: "local",
  port: 3000,
  servePort: 5000,
  startingDebugPort: 8860,
  extensionManifestVersion: 6.0,
  requiredRuntimeVersion: 9.0,
  hosts: [
    { name: "ILST", version: "[0.0,99.9]" }, 
  ],

  type: "Panel",
  // Иконки обязательны: vite-cep-plugin ВСЕГДА генерирует блок <Icons> в manifest
  // и интерполирует undefined, если поля не заданы — это даёт битые ссылки
  // <Icon>undefined</Icon>, из-за которых Illustrator отказывается ставить плагин.
  // Путь ./assets/ — куда copyAssets кладёт файлы в пакете (без префикса src/).
  iconDarkNormal: "./assets/light-icon.png",
  iconNormal: "./assets/dark-icon.png",
  iconDarkNormalRollOver: "./assets/light-icon.png",
  iconNormalRollOver: "./assets/dark-icon.png",
  parameters: ["--v=0", "--enable-nodejs", "--mixed-context"],
  width: 600,
  height: 700,

  panels: [
    {
      mainPath: "./main/index.html",
      name: "main",
      panelDisplayName: "VDGenerator", 
      autoVisible: true,
      width: 600,
      height: 700
    },
  ],
  build: {
    jsxBin: "off",
    sourceMap: true,
  },
  zxp: {
    country: "US",
    province: "CA",
    org: "Company",
    password: "password",
    tsa: [
      "http://timestamp.digicert.com/", // Windows Only
      "http://timestamp.apple.com/ts01", // MacOS Only
    ],
    allowSkipTSA: false,
    sourceMap: false,
    jsxBin: "off",
  },
  installModules: [],
  // Иконки копируются в пакет по пути ./assets/ (на него же ссылается manifest).
  // copyFiles копирует src/<asset> → dist/cep/<asset>.
  copyAssets: ["assets/dark-icon.png", "assets/light-icon.png"],
  copyZipAssets: [],
};
export default config;
