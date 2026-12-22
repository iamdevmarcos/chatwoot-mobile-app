import { createContext, useContext } from 'react';

export const SheetSurfaceContext = createContext(false);

export const useIsOnSheet = () => useContext(SheetSurfaceContext);
