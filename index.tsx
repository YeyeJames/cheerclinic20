
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';

const mount = () => {
  const container = document.getElementById('root');
  if (!container) return;
  
  console.log("System initializing...");
  
  try {
    const root = ReactDOM.createRoot(container);
    root.render(
      <React.StrictMode>
        <App />
      </React.StrictMode>
    );
    console.log("System successfully mounted.");
  } catch (error) {
    console.error("Critical Mount Error:", error);
    container.innerHTML = `<div style="padding:40px; color:#ef4444; font-weight:bold; text-align:center;">
      <h2 style="font-size:24px;">系統掛載失敗</h2>
      <p style="margin-top:10px;">請檢查網路連線或更新瀏覽器。</p>
    </div>`;
  }
};

// 直接執行，script type="module" 本身就是非同步且會在 DOM 準備好後執行
mount();
