import React from 'react';
import ReactDOM from 'react-dom/client';

// الخط مُضمَّن داخل التطبيق ليعمل بدون إنترنت (العربية + اللاتينية فقط)
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/ibm-plex-sans-arabic/latin-400.css';
import '@fontsource/ibm-plex-sans-arabic/latin-500.css';
import '@fontsource/ibm-plex-sans-arabic/latin-600.css';
import '@fontsource/ibm-plex-sans-arabic/latin-700.css';
import './index.css';

import App from './App.jsx';
import { AppProvider } from './store/AppContext.jsx';
import { UIProvider } from './store/UIContext.jsx';
import { registerServiceWorker, listenForInstallPrompt } from './registerSW.js';

listenForInstallPrompt();
registerServiceWorker();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <UIProvider>
        <App />
      </UIProvider>
    </AppProvider>
  </React.StrictMode>
);
