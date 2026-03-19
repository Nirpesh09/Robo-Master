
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
import { ShieldAlert } from "lucide-react";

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
  const [errorDetails, setErrorDetails] = useState<string | null>(null);
  const { toast } = useToast();
  const auth = useAuth();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorDetails(null);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    
    try {
      await signInWithPopup(auth, provider);
      toast({ title: "Authorized", description: "System access granted via Google." });
    } catch (error: any) {
      console.error("Auth Error:", error);
      if (error.code === 'auth/operation-not-allowed') {
        setErrorDetails("Google Sign-In is not enabled. Go to Firebase Console -> Authentication -> Sign-in method and enable 'Google'.");
      }
      toast({ 
        variant: "destructive", 
        title: "Connection Failed", 
        description: error.message 
      });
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
        setErrorDetails("Email/Password login is disabled. Enable it in the Firebase Console under Authentication -> Sign-in method.");
      }
      toast({ variant: "destructive", title: "Auth Error", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-white/10 bg-zinc-950/50 backdrop-blur-3xl shadow-2xl rounded-[2.5rem] overflow-hidden">
      <CardHeader className="text-center pt-16 pb-8 space-y-2">
        <CardTitle className="text-5xl font-black italic tracking-tighter text-primary uppercase leading-none">
          ROBO MASTER
        </CardTitle>
        <CardDescription className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-[10px]">
          Neural Intelligence System
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {errorDetails && (
          <Alert variant="destructive" className="bg-red-500/10 border-red-500/50 text-red-200">
            <ShieldAlert className="h-4 w-4" />
            <AlertTitle className="font-bold uppercase tracking-widest text-xs">Configuration Required</AlertTitle>
            <AlertDescription className="text-xs mt-1 leading-relaxed">
              {errorDetails}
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
            <span className="bg-[#09090b] px-4 text-zinc-700">Manual Override</span>
          </div>
        </div>

        <div className="space-y-3">
          <Input
            type="email"
            placeholder="Network ID (Email)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20"
          />
          <Input
            type="password"
            placeholder="Security Token"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20"
          />
          <Button 
            className="w-full h-12 rounded-xl bg-primary text-black font-black uppercase italic tracking-tighter hover:bg-white transition-all" 
            onClick={handleEmailAuth}
            disabled={isLoading}
          >
            {isSignUp ? "Initialize Protocol" : "Authorize Access"}
          </Button>
          
          <Button 
            variant="link" 
            className="w-full text-zinc-500 hover:text-white text-xs font-bold uppercase tracking-widest"
            onClick={() => setIsSignUp(!isSignUp)}
          >
            {isSignUp ? "Return to Login" : "Register New Operator"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
