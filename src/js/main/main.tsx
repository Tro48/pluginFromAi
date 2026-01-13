import { ActionButton, Provider } from '@react-spectrum/s2';
import { Route, Routes, useHref, useNavigate, type NavigateOptions } from 'react-router';
import "./main.scss";
import DropZone from '../components/DropZone/DropZone';

// Configure the type of the `routerOptions` prop on all React Spectrum components.
declare module '@react-spectrum/s2' {
  interface RouterConfig {
    routerOptions: NavigateOptions
  }
}

export const App = () => {
  const navigate = useNavigate();
  return (
    <Provider background="base" router={{navigate, useHref}}>
      <Routes>
        <Route path="/main" element={
          <div className='main'>
            <h1 className='app-header'>Переменные данные</h1>
            <div className='addDataBaseBlock'>
              <DropZone/>
              <ActionButton>Создать базу</ActionButton>
            </div>
          </div>} />
      </Routes>
    </Provider>
  );
};
