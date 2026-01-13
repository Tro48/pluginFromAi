import { Provider } from '@react-spectrum/s2';
import { useState } from 'react';
import { Route, Routes, useHref, useNavigate, type NavigateOptions } from 'react-router';
import DropZone from '../components/DropZone/DropZone';
import { generateCode } from '../lib/utils/genCode';
import "./main.scss";

// Configure the type of the `routerOptions` prop on all React Spectrum components.
declare module '@react-spectrum/s2' {
  interface RouterConfig {
    routerOptions: NavigateOptions
  }
}

export const App = () => {
  const [isClicked, setIsClicked] = useState(false);
  const navigate = useNavigate();
  return (
    <Provider background="base" router={{navigate, useHref}}>
      <Routes>
        <Route path="/main" element={
          <div className='main'>
            <h1 className='app-header'>Переменные данные</h1>
            <div className='addDataBaseBlock'>
              <DropZone/>
              <button onClick={()=>{setIsClicked(!isClicked)}}>Создать код</button>
            </div>
            {isClicked? generateCode('R', '123456789012', 'code128', true) : <div></div>}
          </div>} />
      </Routes>
    </Provider>
  );
};
