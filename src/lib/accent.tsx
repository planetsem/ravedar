import { createContext, useContext, type ReactNode } from 'react';
import { defaultAccent, type Accent } from './theme';

const AccentContext = createContext<Accent>(defaultAccent);

/** Sets the colour theme for everything below (app-wide or per rave page). */
export function AccentProvider({ value, children }: { value: Accent; children: ReactNode }) {
  return <AccentContext.Provider value={value}>{children}</AccentContext.Provider>;
}

export const useAccent = () => useContext(AccentContext);
