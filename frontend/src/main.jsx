import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

console.log('B2G App initializing...');

try {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  console.log('B2G App rendered successfully.');
} catch (error) {
  console.error('B2G App failed to render:', error);
}
