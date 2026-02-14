"use client";

import { useState, useEffect } from "react";
import { AuthForm } from "@/components/auth-form";
import { ChatInterface } from "@/components/chat-interface";
import { Skeleton } from "@/components/ui/skeleton";

export default function Home() {
  const [user, setUser] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loggedInUser = localStorage.getItem("loggedInRoboUser");
    if (loggedInUser) {
      setUser(loggedInUser);
    }
    setHydrated(true);
  }, []);

  const handleLogin = (username: string) => {
    localStorage.setItem("loggedInRoboUser", username);
    setUser(username);
  };

  const handleLogout = () => {
    localStorage.removeItem("loggedInRoboUser");
    window.location.reload();
  };
  
  if (!hydrated) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-2 sm:p-4">
        <div className="w-full max-w-md space-y-4">
            <Skeleton className="h-12 w-1/2 mx-auto" />
            <Skeleton className="h-8 w-3/4 mx-auto" />
            <div className="pt-4 space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
        </div>
      </main>
    );
  }

  return (
    <main className={`flex flex-col items-center justify-center min-h-screen ${user ? 'p-0 sm:p-4' : 'p-2 sm:p-4'}`}>
      {user ? (
        <ChatInterface user={user} onLogout={handleLogout} />
      ) : (
        <AuthForm onLogin={handleLogin} />
      )}
    </main>
  );
}
