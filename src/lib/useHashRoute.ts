import { useCallback, useEffect, useState } from 'react';

function current(): string {
  const raw = window.location.hash.replace(/^#/, '');
  return raw === '' || raw === '/' ? '/dashboard' : raw;
}

/** Tiny hash router: keeps the app working on GitHub Pages with no server rewrites. */
export function useHashRoute(): [string, (to: string) => void] {
  const [path, setPath] = useState(current);
  useEffect(() => {
    const onChange = () => {
      setPath(current());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const go = useCallback((to: string) => {
    window.location.hash = to;
  }, []);
  return [path, go];
}
