import React from 'react';
import ReactDOM from 'react-dom/client';
import { ThemeProvider } from './context/ThemeContext';
import App from './App';
import { startSilentAppRefresh } from './utils/silentAppRefresh';
import './index.css';
import './styles/workspace-glass.css';

startSilentAppRefresh();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
