import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initPWAUpdates} from './lib/pwa.ts';

initPWAUpdates();

createRoot(document.getElementById('root')!).render(<App />);
