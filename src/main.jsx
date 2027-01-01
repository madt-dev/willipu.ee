import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { browserLanguage, localePath, pathLanguage } from './locales.js'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/pt-serif/400.css'
import '@fontsource/pt-serif/700.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/500.css'
import './styles.css'

const path = window.location.pathname
const lang = path === '/' ? browserLanguage() : pathLanguage(path)
if (path === '/' && lang !== 'et') window.history.replaceState(null, '', localePath(lang) + window.location.search + window.location.hash)
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App initialLang={lang} /></React.StrictMode>,
)
