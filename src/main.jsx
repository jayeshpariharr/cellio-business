import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { BusinessProvider } from './context/BusinessContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BusinessProvider>
      <App />
    </BusinessProvider>
  </React.StrictMode>
);
