
"use client";

import { useState, useEffect } from "react";
import { AuthForm } from "@/components/auth-form";
import { ChatInterface } from "@/components/chat-interface";
import { useUser, useFirestore } from "@/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { doc, getDoc } from "firebase/firestore";

export default function Home() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [hasProfile, setHasProfile] = useState(false);

  useEffect(() => {
    async function checkProfile() {
      if (user) {
        setIsProfileLoading(true);
        try {
          const userDoc = await getDoc(doc(db, "userProfiles", user.uid));
          setHasProfile(userDoc.exists() && !!userDoc.data().securityToken);
        } catch (error) {
          console.error("Profile check failed:", error);
          setHasProfile(false);
        } finally {
          setIsProfileLoading(false);
        }
      } else {
        setIsProfileLoading(false);
        setHasProfile(false);
      }
    }
    checkProfile();
  }, [user, db]);

  // Loading state with a cinematic feel
  if (isUserLoading || (user && isProfileLoading)) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-2 sm:p-4 bg-black">
        <div className="w-full max-w-md space-y-4">
            <Skeleton className="h-12 w-1/2 mx-auto bg-white/5" />
            <Skeleton className="h-8 w-3/4 mx-auto bg-white/5" />
            <div className="pt-4 space-y-4">
              <Skeleton className="h-10 w-full bg-white/5" />
              <Skeleton className="h-10 w-full bg-white/5" />
              <Skeleton className="h-12 w-full bg-white/5" />
            </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col min-h-screen bg-black">
      {user && hasProfile ? (
        <ChatInterface user={user.displayName || user.email || "Explorer"} />
      ) : (
        <div className="flex-1 flex items-center justify-center p-4">
          <AuthForm />
        </div>
      )}
    </main>
  );
}
