import { useLocation } from "wouter";

/** Back to the previous screen, or to `fallback` when the app was opened on this one. */
export function useGoBack(fallback: string) {
  const [, setLocation] = useLocation();
  return () => {
    if (window.history.length > 1) window.history.back();
    else setLocation(fallback);
  };
}
