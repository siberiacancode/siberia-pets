import { useEffect, useState } from 'react';

/** VS Code marks its theme on <body>, including the high contrast variants. */
const themeMode = (): 'dark' | 'light' =>
  /vscode-(?:light|high-contrast-light)/.test(document.body.className) ? 'light' : 'dark';

export const useThemeMode = () => {
  const [mode, setMode] = useState(themeMode);
  useEffect(() => {
    const observer = new MutationObserver(() => setMode(themeMode()));
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return mode;
};
