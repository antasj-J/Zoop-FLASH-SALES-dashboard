"use client";

import { createContext, useContext, useState, useEffect } from "react";

export type CurrentUser = string; // operator name or "Guest"

interface UserCtx {
  currentUser: CurrentUser | null; // null until identified
  ready: boolean;                  // localStorage has been read
  setCurrentUser: (name: CurrentUser) => void;
  signOut: () => void;
}

const Ctx = createContext<UserCtx>({
  currentUser: null,
  ready: false,
  setCurrentUser: () => {},
  signOut: () => {},
});

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUserState] = useState<CurrentUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("zoop_user");
    if (saved) setCurrentUserState(saved);
    setReady(true);
  }, []);

  function setCurrentUser(name: CurrentUser) {
    localStorage.setItem("zoop_user", name);
    setCurrentUserState(name);
  }
  function signOut() {
    localStorage.removeItem("zoop_user");
    setCurrentUserState(null);
  }

  return (
    <Ctx.Provider value={{ currentUser, ready, setCurrentUser, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export const useCurrentUser = () => useContext(Ctx);
