// Runs before first paint (inlined in <head>) so there's no flash of the wrong theme.
// 'upnext-theme' in localStorage = "light" | "dark"; no entry = follow the system setting.
export const THEME_KEY = "upnext-theme";
export const THEME_COLORS = { light: "#FFF8EF", dark: "#121130" } as const;

const script = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.setAttribute('data-theme',t);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'${THEME_COLORS.dark}':'${THEME_COLORS.light}')})();`;

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
