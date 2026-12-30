import { createRoot } from 'react-dom/client'
import '@fontsource/barlow-condensed/latin-400.css'
import '@fontsource/barlow-condensed/latin-600.css'
import './styles.css'
import App from './App'
import { lang } from './i18n.js'

document.documentElement.lang = lang
createRoot(document.getElementById('root')).render(<App />)
