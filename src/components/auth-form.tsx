
"use client";

import { useState } from "react";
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
import { useAuth } from "@/firebase";
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from "firebase/auth";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShieldAlert, Globe, Mail } from "lucide-react";

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

export function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorDetails, setErrorDetails] = useState<{title: string, message: string} | null>(null);
  const { toast } = useToast();
  const auth = useAuth();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorDetails(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    
    try {
      const result = await signInWithPopup(auth, provider);
      const isCreator = result.user.email === 'parulnirpesh@gmail.com';
      toast({ 
        title: isCreator ? "Welcome Home, Creator" : "Authorized", 
        description: isCreator ? "Full administrative control granted." : "System access granted via Google." 
      });
    } catch (error: any) {
      console.error("Auth Error:", error);
      if (error.code === 'auth/operation-not-allowed') {
        setErrorDetails({
          title: "Google Sign-In Disabled",
          message: "Please enable 'Google' as a sign-in provider in the Firebase Console (Build > Authentication > Sign-in method)."
        });
      } else {
        toast({ 
          variant: "destructive", 
          title: "Connection Failed", 
          description: error.message 
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (!email || !password) {
      toast({ variant: "destructive", title: "Missing Data", description: "All fields are required." });
      return;
    }
    setIsLoading(true);
    setErrorDetails(null);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
        toast({ title: "Success", description: "New operator account initialized." });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast({ title: "Authorized", description: "Manual access sequence complete." });
      }
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed') {
        setErrorDetails({
          title: "Email/Password Disabled",
          message: "Please enable 'Email/Password' as a sign-in provider in the Firebase Console (Build > Authentication > Sign-in method)."
        });
      } else {
        toast({ variant: "destructive", title: "Auth Error", description: error.message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md px-4 py-8 animate-in fade-in zoom-in-95 duration-500">
      <Card className="border-white/10 bg-zinc-950/50 backdrop-blur-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-[2.5rem] overflow-hidden">
        <CardHeader className="text-center pt-12 pb-6 space-y-2">
          <CardTitle className="text-5xl font-black italic tracking-tighter text-primary uppercase leading-none">
            ROBO MASTER
          </CardTitle>
          <CardDescription className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-[10px]">
            Neural Intelligence System
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {errorDetails && (
            <Alert variant="destructive" className="bg-red-500/10 border-red-500/50 text-red-200 rounded-2xl animate-in slide-in-from-top-2">
              <ShieldAlert className="h-5 w-5" />
              <AlertTitle className="font-black uppercase tracking-widest text-xs mb-1">{errorDetails.title}</AlertTitle>
              <AlertDescription className="text-[11px] leading-relaxed opacity-90">
                {errorDetails.message}
              </AlertDescription>
            </Alert>
          )}

          <Button 
            variant="outline" 
            className="w-full h-14 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold gap-3 transition-all active:scale-95" 
            onClick={handleGoogleSignIn}
            disabled={isLoading}
          >
            <GoogleIcon />
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/5" />
            </div>
            <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.2em]">
              <span className="bg-[#09090b] px-4 text-zinc-700 italic">Manual Override</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Input
                type="email"
                placeholder="Network ID (Email)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20 placeholder:text-zinc-700"
              />
              <Input
                type="password"
                placeholder="Security Token"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20 placeholder:text-zinc-700"
              />
            </div>
            
            <Button 
              className="w-full h-12 rounded-xl bg-primary text-black font-black uppercase italic tracking-tighter hover:bg-white transition-all shadow-xl shadow-primary/10" 
              onClick={handleEmailAuth}
              disabled={isLoading}
            >
              {isSignUp ? "Initialize Protocol" : "Authorize Access"}
            </Button>
            
            <Button 
              variant="link" 
              className="w-full text-zinc-600 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors"
              onClick={() => setIsSignUp(!isSignUp)}
            >
              {isSignUp ? "Already Registered? Login" : "Register New Operator"}
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <p className="mt-8 text-center text-[8px] text-zinc-800 font-black uppercase tracking-[0.3em]">
        Encrypted Session Protocol v2.9 // Ready for Deployment
      </p>
    </div>
  );
}
