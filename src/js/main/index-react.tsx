import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from 'react-router';
import "../index.scss";
import { initBolt } from "../lib/utils/bolt";
import { App } from "./main";

initBolt();

ReactDOM.createRoot(document.getElementById("app") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
