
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
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/firebase";
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { Chrome } from "lucide-react";

export function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const { toast } = useToast();
  const auth = useAuth();

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast({ title: "Welcome to Robo Master", description: "Successfully signed in with Google." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Authentication Failed", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (!email || !password) {
      toast({ variant: "destructive", title: "Input Required", description: "Please enter both email and password." });
      return;
    }
    setIsLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
        toast({ title: "Account Created", description: "Welcome to the elite tier." });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast({ title: "Access Granted", description: "Welcome back, Operator." });
      }
    } catch (error: any) {
      toast({ variant: "destructive", title: "Auth Error", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md border-white/10 bg-zinc-950/50 backdrop-blur-3xl shadow-2xl shadow-primary/5 relative rounded-[2rem] overflow-hidden">
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>
      <CardHeader className="text-center pt-16 pb-8 space-y-2">
        <CardTitle className="text-5xl font-black italic tracking-tighter text-primary uppercase leading-none">
          ROBO MASTER
        </CardTitle>
        <CardDescription className="text-zinc-500 font-bold uppercase tracking-[0.3em] text-[10px]">
          Neural Intelligence System
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <Button 
          variant="outline" 
          className="w-full h-14 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 text-white font-bold gap-3 transition-all active:scale-95" 
          onClick={handleGoogleSignIn}
          disabled={isLoading}
        >
          <Chrome size={20} className="text-primary" />
          Continue with Google
        </Button>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-white/5" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.2em]">
            <span className="bg-[#09090b] px-4 text-zinc-700">Protocol Interface</span>
          </div>
        </div>

        <div className="space-y-3">
          <Input
            type="email"
            placeholder="Network ID (Email)"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20 transition-all"
          />
          <Input
            type="password"
            placeholder="Security Token"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-white/5 border-white/10 rounded-xl h-12 text-zinc-300 focus:ring-primary/20 transition-all"
          />
          <Button 
            className="w-full h-12 rounded-xl bg-primary text-black font-black uppercase italic tracking-tighter hover:bg-white transition-all shadow-xl shadow-primary/10" 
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
            {isSignUp ? "Already Registered? Login" : "New Operator? Register Now"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
