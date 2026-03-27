import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1c231e',
            color: '#e8f0e9',
            border: '1px solid #2a3a2d',
            fontFamily: 'Rajdhani, sans-serif',
            fontWeight: 600,
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
