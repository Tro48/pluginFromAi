import { ActionButton, Provider } from '@react-spectrum/s2';
import { Route, Routes, useHref, useNavigate, type NavigateOptions } from 'react-router';
import "./main.scss";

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
      {/* Your app here... */}
      <Routes>
        <Route path="/main" element={<div><ActionButton>Action</ActionButton></div>} />
        {/* ... */}
      </Routes>
    </Provider>
  );
};
