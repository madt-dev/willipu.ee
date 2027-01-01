export const SUPPORTED = ['et', 'en', 'de', 'fi', 'lv', 'lt', 'ru']
export const localePath = lang => lang === 'et' ? '/' : `/${lang}/`
export const pathLanguage = pathname => SUPPORTED.find(lang => localePath(lang) === pathname || `/${lang}` === pathname) || 'et'
export function browserLanguage() {
  try { const saved = localStorage.getItem('willipu_lang'); if (SUPPORTED.includes(saved)) return saved } catch {}
  const preferred = (navigator.languages || [navigator.language]).map(l => l?.split('-')[0].toLowerCase()).find(l => SUPPORTED.includes(l))
  return preferred || 'et'
}
