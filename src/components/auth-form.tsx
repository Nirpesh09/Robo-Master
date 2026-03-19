
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth, useFirestore } from "@/firebase";
import { 
  signInWithPopup, 
  GoogleAuthProvider,
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { ShieldAlert, Lock, Fingerprint, Mail, KeyRound, UserPlus } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

type AuthStep = "AUTH" | "INITIALIZE_SECURITY";

export function AuthForm() {
  const [step, setStep] = useState<AuthStep>("AUTH");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [securityToken, setSecurityToken] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorDetails, setErrorDetails] = useState<{title: string, message: string} | null>(null);
  
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();

  const checkUserProfile = async (user: User) => {
    try {
      const userDoc = await getDoc(doc(db, "userProfiles", user.uid));
      if (userDoc.exists() && userDoc.data().securityToken) {
        toast({ title: "Authorized", description: "Neural connection established." });
        // page.tsx handles the switch to ChatInterface based on presence of securityToken
      } else {
        setCurrentUser(user);
        setStep("INITIALIZE_SECURITY");
      }
    } catch (err) {
      console.error("Profile check error:", err);
      setCurrentUser(user);
      setStep("INITIALIZE_SECURITY");
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorDetails(null);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await checkUserProfile(result.user);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user') {
        toast({ title: "Operation Cancelled", description: "Google sign-in window was closed." });
      } else {
        console.error("Auth Error:", error);
        toast({ variant: "destructive", title: "Connection Failed", description: error.message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignIn = async () => {
    if (!email || !password) {
      toast({ variant: "destructive", title: "Input Required", description: "Please enter your email and secret key." });
      return;
    }
    setIsLoading(true);
    setErrorDetails(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      await checkUserProfile(result.user);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Login Failed", description: "Invalid credentials or unauthorized access." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailSignUp = async () => {
    if (!email || !password) {
      toast({ variant: "destructive", title: "Input Required", description: "Please provide a valid email and secret key." });
      return;
    }
    setIsLoading(true);
    setErrorDetails(null);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      setCurrentUser(result.user);
      setStep("INITIALIZE_SECURITY");
    } catch (error: any) {
      toast({ variant: "destructive", title: "Signup Failed", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInitializeSecurity = async () => {
    if (!currentUser || !securityToken) return;
    
    setIsLoading(true);
    try {
      const isCreator = currentUser.email === 'parulnirpesh@gmail.com';
      
      if (isCreator && securityToken !== 'Nirpesh099') {
          toast({ variant: "destructive", title: "Access Denied", description: "Master Creator security token is invalid." });
          setIsLoading(false);
          return;
      }

      await setDoc(doc(db, "userProfiles", currentUser.uid), {
        id: currentUser.uid,
        username: currentUser.displayName || email.split('@')[0] || "Explorer",
        email: currentUser.email,
        securityToken: securityToken,
        isCreator: isCreator,
        createdAt: serverTimestamp(),
      });

      toast({ 
        title: isCreator ? "Welcome Home, Master Creator" : "Security Initialized", 
        description: "Your neural profile is now active." 
      });
      
      // Force reload to pick up profile changes in page.tsx
      window.location.reload();
    } catch (error: any) {
      toast({ variant: "destructive", title: "Setup Failed", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "INITIALIZE_SECURITY") {
    return (
      <div className="w-full max-w-md px-4 py-8 animate-in fade-in zoom-in-95 duration-500">
        <Card className="border-primary/20 bg-zinc-950/80 backdrop-blur-3xl shadow-[0_0_80px_rgba(0,255,240,0.15)] rounded-[2.5rem] overflow-hidden border-2">
          <CardHeader className="text-center pt-12 pb-6 space-y-4">
            <div className="mx-auto w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/30 animate-pulse">
                <Lock className="text-primary h-8 w-8" />
            </div>
            <CardTitle className="text-3xl font-black italic tracking-tighter text-primary uppercase leading-none">
              INITIALIZE SECURITY
            </CardTitle>
            <CardDescription className="text-zinc-500 font-bold uppercase tracking-[0.2em] text-[10px]">
              Set your unique Neural Access Token
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pb-12">
            <div className="space-y-4">
               <div className="relative">
                 <Fingerprint className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-700 h-5 w-5" />
                 <Input
                    type="password"
                    placeholder="Enter Security Token"
                    value={securityToken}
                    onChange={(e) => setSecurityToken(e.target.value)}
                    className="bg-white/5 border-white/10 rounded-xl h-14 pl-12 text-zinc-300 focus:ring-primary/20 placeholder:text-zinc-800 font-code text-xl"
                  />
               </div>
               <p className="text-[9px] text-zinc-600 text-center font-bold uppercase tracking-widest italic">
                  {currentUser?.email === 'parulnirpesh@gmail.com' ? "Creator authentication required" : "This token is required for all future neural commands"}
               </p>
               <Button 
                className="w-full h-14 rounded-xl bg-primary text-black font-black uppercase italic tracking-tighter hover:bg-white transition-all shadow-xl shadow-primary/20" 
                onClick={handleInitializeSecurity}
                disabled={isLoading || !securityToken}
              >
                Establish Neural Link
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md px-4 py-8 animate-in fade-in zoom-in-95 duration-500">
      <Card className="border-white/10 bg-zinc-950/50 backdrop-blur-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-[2.5rem] overflow-hidden border border-white/5">
        <CardHeader className="text-center pt-12 pb-6 space-y-2">
          <CardTitle className="text-5xl font-black italic tracking-tighter text-primary uppercase leading-none">
            ROBO MASTER
          </CardTitle>
          <CardDescription className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-[10px]">
            Neural Intelligence System
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8 pb-12">
          {errorDetails && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/50 text-red-200 rounded-2xl">
              <ShieldAlert className="h-5 w-5" />
              <AlertTitle className="font-black uppercase tracking-widest text-xs mb-1">{errorDetails.title}</AlertTitle>
              <AlertDescription className="text-[11px] opacity-90">{errorDetails.message}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-6">
            <Button 
              variant="outline" 
              className="w-full h-16 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold gap-3 transition-all active:scale-95" 
              onClick={handleGoogleSignIn}
              disabled={isLoading}
            >
              <GoogleIcon />
              Continue with Google
            </Button>

            <div className="relative flex items-center gap-4 py-2">
              <div className="flex-1 h-px bg-white/5" />
              <span className="text-[10px] text-zinc-700 font-black uppercase tracking-[0.2em]">OR NEURAL EMAIL</span>
              <div className="flex-1 h-px bg-white/5" />
            </div>

            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 bg-white/5 rounded-xl h-12 mb-4">
                <TabsTrigger value="login" className="data-[state=active]:bg-primary data-[state=active]:text-black rounded-lg text-xs font-bold uppercase tracking-widest">Login</TabsTrigger>
                <TabsTrigger value="signup" className="data-[state=active]:bg-primary data-[state=active]:text-black rounded-lg text-xs font-bold uppercase tracking-widest">Register</TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="space-y-4">
                <div className="space-y-3">
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-700 h-4 w-4" />
                    <Input 
                      placeholder="Neural ID (Email)" 
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      className="bg-white/5 border-white/10 rounded-xl h-12 pl-12 text-zinc-300 placeholder:text-zinc-800"
                    />
                  </div>
                  <div className="relative">
                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-700 h-4 w-4" />
                    <Input 
                      type="password"
                      placeholder="Secret Key" 
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      className="bg-white/5 border-white/10 rounded-xl h-12 pl-12 text-zinc-300 placeholder:text-zinc-800"
                    />
                  </div>
                </div>
                <Button 
                  className="w-full h-14 rounded-2xl bg-white text-black font-black uppercase italic tracking-tighter hover:bg-primary transition-all shadow-xl shadow-black/50"
                  onClick={handleEmailSignIn}
                  disabled={isLoading}
                >
                  Authorize Session
                </Button>
              </TabsContent>

              <TabsContent value="signup" className="space-y-4">
                <div className="space-y-3">
                  <Input 
                    placeholder="Neural ID (Email)" 
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300"
                  />
                  <Input 
                    type="password"
                    placeholder="Secret Key" 
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300"
                  />
                </div>
                <Button 
                  className="w-full h-14 rounded-2xl bg-primary text-black font-black uppercase italic tracking-tighter hover:bg-white transition-all shadow-xl shadow-primary/20"
                  onClick={handleEmailSignUp}
                  disabled={isLoading}
                >
                  Register Neural Unit
                </Button>
              </TabsContent>
            </Tabs>
          </div>
        </CardContent>
      </Card>
      
      <p className="mt-8 text-center text-[8px] text-zinc-800 font-black uppercase tracking-[0.3em]">
        Encrypted Session Protocol v3.1 // Persistence Enabled
      </p>
    </div>
  );
}
