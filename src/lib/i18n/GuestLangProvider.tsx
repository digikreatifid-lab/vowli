"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { createGuestI18n, type GuestI18n, type GuestLang } from "@/lib/i18n/guest";

const Ctx = createContext<GuestI18n>(createGuestI18n("id"));

export function GuestLangProvider({ lang, children }: { lang: GuestLang; children: ReactNode }) {
  const value = useMemo(() => createGuestI18n(lang), [lang]);
  return (
    <Ctx.Provider value={value}>
      <div lang={lang === "id" ? "id" : lang === "ms" ? "ms-MY" : lang === "ar" ? "ar-AE" : "en-GB"} dir={value.dir} className="contents">
        {children}
      </div>
    </Ctx.Provider>
  );
}

export function useGuest(): GuestI18n {
  return useContext(Ctx);
}
