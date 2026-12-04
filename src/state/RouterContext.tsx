import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

interface ParsedHash {
  path: string;
  query: URLSearchParams;
  raw: string;
}

function parseHash(rawHash: string): ParsedHash {
  const stripped = rawHash.replace(/^#/, '');
  const [rawPath, rawQuery = ''] = stripped.split('?');
  let path = rawPath || '/';
  if (!path.startsWith('/')) {
    path = '/' + path;
  }
  if (path.length > 1 && path.endsWith('/')) {
    path = path.slice(0, -1);
  }
  return {
    path,
    query: new URLSearchParams(rawQuery),
    raw: rawHash,
  };
}

interface RouterContextValue {
  path: string;
  query: URLSearchParams;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [parsed, setParsed] = useState<ParsedHash>(() =>
    parseHash(window.location.hash),
  );

  useEffect(() => {
    const handleHashChange = () => {
      setParsed(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = useCallback(
    (to: string, options?: { replace?: boolean }) => {
      const normalized = to.startsWith('#')
        ? to
        : '#' + (to.startsWith('/') ? to : '/' + to);
      if (options?.replace) {
        window.history.replaceState(null, '', normalized);
        setParsed(parseHash(normalized));
      } else {
        if (window.location.hash === normalized) {
          setParsed(parseHash(normalized));
        } else {
          window.location.hash = normalized;
        }
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const value = useMemo(
    () => ({
      path: parsed.path,
      query: parsed.query,
      navigate,
    }),
    [parsed.path, parsed.query, navigate],
  );

  return (
    <RouterContext.Provider value={value}>{children}</RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}
