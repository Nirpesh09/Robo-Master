
"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { 
  Send, Bot, Paperclip, Cog, BadgeCheck, Star, LogOut, 
  MessageSquare, LayoutGrid, History, Code2, Lock, Cpu, 
  ShieldCheck, UserCog, Zap, Trash2, Smartphone
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { useAuth, useUser } from "@/firebase";
import { signOut } from "firebase/auth";

interface ChatInterfaceProps {
  user: string;
}

interface Message {
  role: "user" | "ai";
  content: string;
  attachmentData?: string;
}

const RoboLogo = ({ className }: { className?: string }) => (
  <div className={cn("relative flex items-center justify-center", className)}>
    <div className="absolute inset-0 bg-primary/30 blur-3xl rounded-full animate-pulse"></div>
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative z-10 drop-shadow-[0_0_20px_rgba(0,255,240,0.8)]">
      <rect x="12" y="16" width="40" height="32" rx="8" stroke="currentColor" strokeWidth="4" className="text-primary" />
      <path d="M20 32H24" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
      <path d="M40 32H44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
      <circle cx="24" cy="26" r="2" fill="currentColor" className="text-white" />
      <circle cx="40" cy="26" r="2" fill="currentColor" className="text-white" />
      <path d="M24 40C24 40 28 44 32 44C36 44 40 40 40 40" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-primary" />
      <path d="M32 8V16" stroke="currentColor" strokeWidth="4" strokeLinecap="round" className="text-primary" />
      <circle cx="32" cy="6" r="2" fill="currentColor" className="text-primary" />
      <line x1="12" y1="20" x2="52" y2="20" stroke="white" strokeWidth="1" strokeOpacity="0.5" className="animate-bounce" />
    </svg>
  </div>
);

const MessageRenderer = ({ content }: { content: string }) => {
    const parts = content.split(/(```[\s\S]*?```)/g).filter(Boolean);
    return (
      <div className="space-y-4">
        {parts.map((part, index) => {
          if (part.startsWith('```')) {
            let codeBlock = part.slice(3, -3);
            let language = 'code';
            const firstLineEnd = codeBlock.indexOf('\n');
            if (firstLineEnd > -1 && !codeBlock.substring(0, firstLineEnd).trim().includes(' ')) {
                language = codeBlock.substring(0, firstLineEnd).trim();
                codeBlock = codeBlock.substring(firstLineEnd + 1);
            }
            return (
                <div key={index} className="my-4 rounded-xl bg-[#0d1117] border border-white/10 font-code text-white/90 overflow-hidden shadow-xl animate-in fade-in duration-500">
                    <div className="flex items-center justify-between bg-zinc-800/50 px-4 py-2 text-xs border-b border-white/5">
                        <span className="text-zinc-400 uppercase tracking-wider font-semibold">{language}</span>
                    </div>
                    <pre className="overflow-x-auto p-4 text-sm leading-relaxed">
                        <code>{codeBlock.trim()}</code>
                    </pre>
                </div>
            );
          }
          return <p key={index} className="whitespace-pre-wrap leading-relaxed opacity-90">{part}</p>;
        })}
      </div>
    );
};

export function ChatInterface({ user }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const auth = useAuth();
  const { user: firebaseUser } = useUser();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);
  
  // Custom Admin check for "Nirpesh"
  const isAdmin = firebaseUser?.email === 'parulnirpesh@gmail.com' || 
                  firebaseUser?.displayName?.toLowerCase().includes('nirpesh') ||
                  user.toLowerCase().includes('nirpesh');
  
  const isPremium = isAdmin || firebaseUser?.email?.endsWith('@nirpesh.ai');

  useEffect(() => {
    if (scrollViewportRef.current) {
        setTimeout(() => {
            if (scrollViewportRef.current) {
                scrollViewportRef.current.scrollTo({
                    top: scrollViewportRef.current.scrollHeight,
                    behavior: "smooth",
                });
            }
        }, 100);
    }
  }, [messages, isLoading]);

  const handleLogout = () => {
    signOut(auth);
    toast({ title: "Session Terminated", description: "Safe travels, Operator." });
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachment) || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: input, attachmentData: attachment?.data }];
    setMessages(newMessages);
    const currentInput = input;
    const currentAttachmentData = attachment?.data;
    setInput("");
    setAttachment(null);
    setIsLoading(true);

    const aiResponse = await askAI(currentInput, user, isPremium, isExpertMode, currentAttachmentData);
    setMessages([...newMessages, { role: "ai", content: aiResponse }]);
    setIsLoading(false);
  };

  return (
    <div className="flex h-screen w-full bg-black text-white overflow-hidden font-body selection:bg-primary/30">
      {/* Side Navigation - Desktop only */}
      <aside className="hidden md:flex w-20 flex-col items-center py-8 border-r border-white/5 space-y-10 shrink-0 bg-zinc-950/50">
        <div className="p-3 bg-primary/10 rounded-2xl text-primary animate-pulse">
          <Cpu size={32} />
        </div>
        <nav className="flex flex-col space-y-8 text-zinc-600">
          <Button variant="ghost" size="icon" className="hover:text-white transition-all"><LayoutGrid size={24} /></Button>
          <Button variant="ghost" size="icon" className="text-white bg-white/5 shadow-lg border border-white/10 rounded-xl"><MessageSquare size={24} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white"><History size={24} /></Button>
        </nav>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        {/* Header - Transparent blur, always on top */}
        <header className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-6 bg-black/50 backdrop-blur-3xl z-40 shrink-0 border-b border-white/5">
          <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-black tracking-tighter uppercase italic leading-none bg-gradient-to-r from-primary to-white bg-clip-text text-transparent">ROBO MASTER AI</span>
              <span className="text-[8px] sm:text-[9px] text-zinc-600 font-bold tracking-[0.4em] uppercase mt-1">Neural Core v3.0</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle className="text-zinc-500 hover:text-white transition-colors" />
            
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-400 hover:text-white hover:bg-white/5 border border-white/10 rounded-xl shadow-2xl transition-all active:scale-95">
                  <Cog size={22} />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#080808] border-white/10 text-white w-[95vw] sm:max-w-md shadow-[0_0_100px_rgba(0,0,0,0.8)] rounded-[2.5rem] p-6 sm:p-8 animate-in zoom-in-95">
                <DialogHeader className="space-y-4">
                  <DialogTitle className="text-3xl font-black uppercase italic tracking-tighter text-primary leading-none">Configuration</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-6">
                    {/* User Profile Card */}
                    <div className="flex items-center gap-4 p-5 rounded-3xl bg-white/5 border border-white/10 shadow-inner">
                        <Avatar className="h-16 w-16 border-2 border-primary/20 p-1">
                            <AvatarImage src={firebaseUser?.photoURL || undefined} className="rounded-full" />
                            <AvatarFallback className="font-black bg-zinc-900 text-primary">{user[0]}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                            <p className="font-black italic uppercase text-lg text-white truncate">{user}</p>
                            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest truncate">{firebaseUser?.email}</p>
                        </div>
                    </div>
                    
                    {/* Status Badge */}
                    <div className={cn("p-4 border rounded-2xl flex items-center justify-between transition-all", 
                        isPremium ? "bg-primary/10 border-primary/20 shadow-[0_0_20px_rgba(0,210,255,0.05)]" : "bg-white/5 border-white/10")}>
                        <div className="flex items-center gap-3">
                            {isPremium ? <Star className="text-primary h-5 w-5 animate-pulse" fill="currentColor" /> : <ShieldCheck className="text-zinc-600 h-5 w-5" />}
                            <p className={cn("font-black italic uppercase text-[11px] sm:text-xs tracking-wider", isPremium ? "text-primary" : "text-zinc-600")}>
                                {isPremium ? "Premium Status: Active" : "Standard Operator"}
                            </p>
                        </div>
                        {isPremium && <BadgeCheck className="text-primary h-6 w-6" />}
                    </div>

                    {/* Admin Panel (NIRPESH ONLY) */}
                    {isAdmin && (
                        <div className="space-y-3 p-5 bg-zinc-950/80 border-2 border-primary/30 rounded-3xl shadow-xl animate-in slide-in-from-bottom-2">
                            <div className="flex items-center gap-2 mb-2">
                                <UserCog className="text-primary h-5 w-5" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary italic">Admin Control Center</p>
                            </div>
                            <Button variant="outline" className="w-full h-11 rounded-xl border-white/10 text-xs font-black uppercase tracking-widest gap-2 hover:bg-primary hover:text-black transition-all group">
                                <Zap size={16} className="text-primary group-hover:text-black" /> Grant Global Premium
                            </Button>
                            <Button variant="outline" className="w-full h-11 rounded-xl border-red-500/30 text-xs font-black uppercase tracking-widest gap-2 text-red-500 hover:bg-red-500 hover:text-white transition-all">
                                <Trash2 size={16} /> Wipe System Logs
                            </Button>
                        </div>
                    )}
                </div>
                <DialogFooter className="flex flex-row gap-3 pt-4">
                    <Button variant="ghost" onClick={handleLogout} className="flex-1 text-red-500 hover:bg-red-500/10 font-black uppercase tracking-widest rounded-xl text-[10px] h-12">Logout</Button>
                    <Button onClick={() => setIsSettingsOpen(false)} className="flex-1 bg-white text-black font-black uppercase italic tracking-widest rounded-xl text-[10px] h-12 hover:scale-105 transition-transform">Dismiss</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="icon" onClick={handleLogout} className="h-10 w-10 text-red-500 hover:bg-red-500/10 rounded-xl border border-red-500/20">
              <LogOut size={22} />
            </Button>
          </div>
        </header>

        {/* Chat Area - Full screen mobile optimized */}
        <div className="flex-1 relative flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 w-full" viewportRef={scrollViewportRef}>
            <div className="flex flex-col min-h-full justify-end">
              <div className="max-w-4xl mx-auto w-full py-12 px-6 space-y-12">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 space-y-12">
                    <div className="animate-in fade-in zoom-in-50 duration-1000">
                      <RoboLogo className="scale-[1.5] sm:scale-[2.5]" />
                    </div>
                    <div className="text-center space-y-6">
                      <h1 className="text-5xl sm:text-8xl font-black tracking-tighter italic uppercase bg-gradient-to-b from-white to-zinc-700 bg-clip-text text-transparent animate-in slide-in-from-bottom-12 duration-1000">
                        ROBO MASTER
                      </h1>
                      <div className="space-y-2 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500">
                        <p className="text-[11px] sm:text-xs text-zinc-600 font-bold tracking-[0.4em] uppercase italic">
                          Ask anything or professional command
                        </p>
                        <div className="h-0.5 w-12 bg-primary mx-auto rounded-full opacity-50"></div>
                      </div>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div key={i} className={cn("flex gap-4 sm:gap-6 group animate-in fade-in slide-in-from-bottom-4 duration-500", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
                      <div className={cn("w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 border-2 transition-transform group-hover:scale-110", 
                        msg.role === 'user' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/30 text-primary shadow-lg shadow-primary/20")}>
                        {msg.role === 'user' ? (
                          <Avatar className="w-full h-full rounded-[inherit]">
                            <AvatarImage src={firebaseUser?.photoURL || undefined} />
                            <AvatarFallback className="font-black bg-zinc-900 text-xs text-primary">{user[0]}</AvatarFallback>
                          </Avatar>
                        ) : <Bot size={24} className="sm:size-7" />}
                      </div>
                      <div className={cn("flex-1 space-y-3 max-w-[85%]", msg.role === 'user' && "text-right")}>
                        {msg.attachmentData && (
                          <div className="relative group/img inline-block ml-auto">
                            <img src={msg.attachmentData} className="rounded-2xl max-h-64 sm:max-h-80 w-auto object-cover border-2 border-white/10 shadow-2xl transition-transform hover:scale-[1.02]" alt="Context" />
                          </div>
                        )}
                        <div className={cn("text-base sm:text-lg leading-relaxed tracking-tight", msg.role === 'user' ? "text-white font-bold italic" : "text-zinc-300 font-medium")}>
                          {msg.role === 'ai' ? <MessageRenderer content={msg.content} /> : msg.content}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {isLoading && (
                  <div className="flex gap-6 animate-pulse">
                    <div className="w-12 h-12 rounded-2xl bg-primary/5 border-2 border-primary/10 flex items-center justify-center shrink-0">
                      <Cpu size={24} className="text-primary/20" />
                    </div>
                    <div className="flex-1 space-y-3 pt-2">
                        <div className="h-4 bg-white/5 rounded-full w-3/4"></div>
                        <div className="h-4 bg-white/5 rounded-full w-1/2"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>

        {/* Input Bar - Anchored to bottom, floating effect */}
        <div className="w-full bg-gradient-to-t from-black via-black/90 to-transparent pt-6 pb-8 sm:pb-12 shrink-0 z-30 px-4">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="relative group">
              <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="relative bg-zinc-900/60 backdrop-blur-3xl border-2 border-white/10 rounded-[2.5rem] sm:rounded-[3rem] p-2 sm:p-3 flex items-center gap-3 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] focus-within:border-primary/50 transition-all group-hover:border-white/20">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 w-10 sm:h-12 sm:w-12 rounded-full text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                  disabled={isLoading}
                >
                  <Paperclip size={20} className="sm:size-6" />
                </Button>
                <input type="file" ref={fileInputRef} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if(file) {
                    const reader = new FileReader();
                    reader.onload = (le) => {
                        setAttachment({ name: file.name, data: le.target?.result as string });
                        toast({ title: "Intelligence Attached", description: `${file.name} is ready for analysis.` });
                    };
                    reader.readAsDataURL(file);
                  }
                }} className="hidden" accept="image/*" />
                
                <Input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Execute neural command..."
                  className="bg-transparent border-none text-base sm:text-xl font-bold focus-visible:ring-0 placeholder:text-zinc-800 h-12 sm:h-14 tracking-tight"
                  disabled={isLoading}
                />

                <Button 
                    type="submit" 
                    disabled={(!input.trim() && !attachment) || isLoading}
                    className="h-10 w-10 sm:w-14 sm:h-14 rounded-full bg-primary text-black hover:bg-white shadow-2xl shadow-primary/40 transition-all flex items-center justify-center shrink-0 active:scale-90"
                >
                  <Send size={20} className="sm:size-7 ml-1" />
                </Button>
              </form>
            </div>

            {/* Quick Actions Pills */}
            <div className="flex items-center justify-center gap-3">
               <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => {
                    if (isPremium) {
                        setIsExpertMode(!isExpertMode);
                        toast({ 
                            title: `Expert Mode ${!isExpertMode ? 'Activated' : 'Deactivated'}`,
                            description: !isExpertMode ? "Neural core optimized for complex logic." : "Returning to general intelligence."
                        });
                    } else {
                        toast({ 
                            variant: "destructive", 
                            title: "Premium Override Required", 
                            description: "Expert Coding protocol is restricted to Premium Operators." 
                        });
                    }
                  }}
                  className={cn("rounded-3xl border-2 px-6 sm:px-8 h-10 sm:h-12 gap-3 font-black uppercase italic text-[10px] sm:text-xs tracking-[0.2em] transition-all", 
                      isExpertMode 
                      ? "bg-primary/20 border-primary text-primary shadow-[0_0_30px_rgba(0,255,240,0.3)]" 
                      : "border-white/5 text-zinc-700 hover:border-white/20 hover:text-white")}
               >
                  <Code2 size={16} className={cn("sm:size-5", isExpertMode && "animate-spin-slow")} />
                  Expert Coding
                  {!isPremium && <Lock size={12} className="opacity-30 ml-2" />}
               </Button>
               
               <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white/5 rounded-full border border-white/5">
                  <Smartphone size={14} className="text-zinc-600" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Mobile Optimized</span>
               </div>
            </div>
          </div>
        </div>

        {/* Dashboard Footer */}
        <footer className="w-full py-2 bg-black border-t border-white/5 flex items-center justify-between px-6 text-[8px] sm:text-[9px] text-zinc-900 uppercase tracking-[0.3em] font-black shrink-0">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                    <span className="text-zinc-700">SYSTEM STATUS: OPTIMAL</span>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-blue-500"></div>
                    <span className="text-zinc-800">UPLINK: ACTIVE</span>
                </div>
            </div>
            <div className="flex items-center gap-6">
                <span className="hidden sm:inline text-zinc-800">ROBO MASTER ENGINE © 2024 // POWERED BY NIRPESH</span>
            </div>
        </footer>
      </main>
    </div>
  );
}
