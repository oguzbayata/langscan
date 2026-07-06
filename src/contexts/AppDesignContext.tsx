import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_APP_DESIGN,
  applyAppDesignToDocument,
  loadAppDesign,
  resetAppDesign,
  saveAppDesign,
  type AppDesignConfig,
} from "@/lib/app-design";

type AppDesignContextValue = {
  design: AppDesignConfig;
  updateDesign: (design: AppDesignConfig) => void;
  resetDesign: () => void;
};

const AppDesignContext = createContext<AppDesignContextValue | null>(null);

export function AppDesignProvider({ children }: { children: ReactNode }) {
  const [design, setDesign] = useState<AppDesignConfig>(DEFAULT_APP_DESIGN);

  useEffect(() => {
    const loaded = loadAppDesign();
    setDesign(loaded);
    applyAppDesignToDocument(loaded);
  }, []);

  const updateDesign = useCallback((next: AppDesignConfig) => {
    setDesign(next);
    saveAppDesign(next);
  }, []);

  const resetDesign = useCallback(() => {
    const defaults = resetAppDesign();
    setDesign(defaults);
  }, []);

  const value = useMemo(
    () => ({ design, updateDesign, resetDesign }),
    [design, updateDesign, resetDesign],
  );

  return <AppDesignContext.Provider value={value}>{children}</AppDesignContext.Provider>;
}

export function useAppDesign() {
  const ctx = useContext(AppDesignContext);
  if (!ctx) {
    throw new Error("useAppDesign must be used within AppDesignProvider");
  }
  return ctx;
}

export function useAppDesignOptional() {
  return useContext(AppDesignContext);
}
