"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { OPERATORS, type Operator } from "@/lib/domain";

interface UserCtx {
  currentUser: Operator;
  setCurrentUser: (name: Operator) => void;
}

const Ctx = createContext<UserCtx>({
  currentUser: "Antas",
  setCurrentUser: () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<Operator>("Antas");

  useEffect(() => {
    const saved = localStorage.getItem("zoop_user") as Operator | null;
    if (saved && OPERATORS.includes(saved)) setCurrentUserState(saved);
  }, []);

  function setCurrentUser(name: Operator) {
    localStorage.setItem("zoop_user", name);
    setCurrentUserState(name);
  }

  return (
    <Ctx.Provider value={{ currentUser, setCurrentUser }}>
      {children}
    </Ctx.Provider>
  );
}

export const useCurrentUser = () => useContext(Ctx);
