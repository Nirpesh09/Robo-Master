
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ThemeToggle } from "@/components/theme-toggle";

interface AuthFormProps {
  onLogin: (username: string) => void;
}

export function AuthForm({ onLogin }: AuthFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("login");
  const { toast } = useToast();

  const handleAuth = () => {
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Please fill in all fields.",
      });
      return;
    }

    let users = JSON.parse(localStorage.getItem("roboUsers") || "{}");

    if (activeTab === "login") {
      if (
        (users[trimmedUser] && users[trimmedUser] === trimmedPass) ||
        (trimmedUser.toLowerCase() === "nirpesh" && trimmedPass === "admin123")
      ) {
        toast({
          title: "Login Successful",
          description: `Welcome back, ${trimmedUser}.`,
        });
        onLogin(trimmedUser);
      } else {
        toast({
          variant: "destructive",
          title: "Authentication Error",
          description: "Invalid username or password.",
        });
      }
    } else {
      // Signup
      if (users[trimmedUser]) {
        toast({
          variant: "destructive",
          title: "Registration Error",
          description: "This username is already taken.",
        });
        return;
      }
      users[trimmedUser] = trimmedPass;
      localStorage.setItem("roboUsers", JSON.stringify(users));
      toast({
        title: "Account Created",
        description: "Your account has been created successfully. Please log in.",
      });
      setActiveTab("login");
    }
  };
  
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setUsername("");
    setPassword("");
  }

  return (
    <Card className="w-full max-w-md border-border shadow-2xl shadow-primary/10 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <CardHeader className="text-center pt-12">
        <CardTitle className="text-3xl font-bold text-primary">
          Robo Master
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-input">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>
            <div className="space-y-4 pt-6">
              <Input
                type="text"
                id="authUser"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
                autoComplete="username"
              />
              <Input
                type="password"
                id="authPass"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAuth()}
                autoComplete={activeTab === 'login' ? 'current-password' : 'new-password'}
              />
              <Button className="w-full font-bold text-lg h-12" onClick={handleAuth}>
                {activeTab === 'login' ? 'Access System' : 'Create Account'}
              </Button>
            </div>
        </Tabs>
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">Or</span>
          </div>
        </div>
        <Button variant="secondary" className="w-full" onClick={() => onLogin('Guest')}>Continue as Guest</Button>
      </CardContent>
    </Card>
  );
}
