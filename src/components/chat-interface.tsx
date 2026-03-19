
"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { 
  Send, Bot, Paperclip, Cog, BadgeCheck, Star, Copy, Check, LogOut, Lock,
  LayoutGrid, MessageSquare, History, Search, ChevronDown, 
  Terminal, Code2, Monitor, SlidersHorizontal, Mic, Cpu, Sparkles, Zap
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
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
            let language = '';
            const firstLineEnd = codeBlock.indexOf('\n');
            if (firstLineEnd > -1 && !codeBlock.substring(0, firstLineEnd).trim().includes(' ')) {
                language = codeBlock.substring(0, firstLineEnd).trim();
                codeBlock = codeBlock.substring(firstLineEnd + 1);
            }
            return (
                <div key={index} className="my-4 rounded-xl bg-[#0d1117] border border-white/10 font-code text-white/90 overflow-hidden shadow-xl">
                    <div className="flex items-center justify-between bg-zinc-800/50 px-4 py-2 text-xs border-b border-white/5">
                        <span className="text-zinc-400 uppercase tracking-wider font-semibold">{language || 'code'}</span>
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
  const isPremium = firebaseUser?.email === 'parulnirpesh@gmail.com' || firebaseUser?.displayName?.toLowerCase().includes('nirpesh');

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

  const handleSend = async (customInput?: string) => {
    const messageToSend = customInput || input;
    if ((!messageToSend.trim() && !attachment) || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: messageToSend, attachmentData: attachment?.data }];
    setMessages(newMessages);
    const currentInput = messageToSend;
    const currentAttachmentData = attachment?.data;
    setInput("");
    setAttachment(null);
    setIsLoading(true);

    const aiResponse = await askAI(currentInput, user, isPremium, isExpertMode, currentAttachmentData);
    setMessages([...newMessages, { role: "ai", content: aiResponse }]);
    setIsLoading(false);
  };

  return (
    <div className="flex h-screen w-full bg-black text-white overflow-hidden font-body">
      <aside className="hidden md:flex w-20 flex-col items-center py-8 border-r border-white/5 space-y-10 shrink-0 bg-zinc-950/50">
        <div className="p-3 bg-primary/10 rounded-2xl text-primary">
          <Cpu size={32} />
        </div>
        <nav className="flex flex-col space-y-8 text-zinc-500">
          <Button variant="ghost" size="icon" className="hover:text-white"><LayoutGrid size={24} /></Button>
          <Button variant="ghost" size="icon" className="text-white bg-white/5"><MessageSquare size={24} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white"><History size={24} /></Button>
        </nav>
      </aside>

      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        <header className="flex items-center justify-between px-4 sm:px-8 py-4 border-b border-white/5 bg-black/50 backdrop-blur-xl z-20 shrink-0">
          <div className="flex flex-col">
              <span className="text-xl font-black tracking-tighter uppercase italic leading-none">ROBO MASTER AI</span>
              <span className="text-[9px] text-zinc-600 font-bold tracking-[0.3em] uppercase mt-1">Neural Engine v2.8</span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle className="text-zinc-400 hover:text-white" />
            
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-400 hover:text-white hover:bg-white/5 border border-white/10 rounded-xl">
                  <Cog size={22} />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#0a0a0a] border-white/10 text-white w-[95vw] sm:max-w-md shadow-2xl">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter">Configuration</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-4">
                    <div className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10">
                        <Avatar className="h-16 w-16 border-2 border-primary/20">
                            <AvatarImage src={firebaseUser?.photoURL || undefined} />
                            <AvatarFallback className="font-black bg-zinc-900">{user[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-black italic uppercase text-lg">{user}</p>
                            <p className="text-xs text-zinc-500">{firebaseUser?.email}</p>
                        </div>
                    </div>
                    
                    {isPremium ? (
                        <div className="p-4 bg-primary/10 border border-primary/20 rounded-2xl flex items-center justify-between">
                            <div className="flex items-center gap-3 text-primary">
                                <Star size={20} fill="currentColor" />
                                <p className="font-black italic uppercase text-sm">Premium Active</p>
                            </div>
                            <BadgeCheck className="text-primary h-6 w-6" />
                        </div>
                    ) : (
                        <Button className="w-full h-12 bg-primary text-black font-black uppercase italic rounded-xl">Upgrade to Premium</Button>
                    )}
                </div>
                <DialogFooter className="flex gap-2">
                    <Button variant="ghost" onClick={handleLogout} className="flex-1 text-red-500 hover:bg-red-500/10 font-bold uppercase rounded-xl">Logout</Button>
                    <Button onClick={() => setIsSettingsOpen(false)} className="flex-1 bg-white text-black font-black uppercase italic rounded-xl">Close</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="icon" onClick={handleLogout} className="h-10 w-10 text-red-500 hover:bg-red-500/10 rounded-xl">
              <LogOut size={22} />
            </Button>
          </div>
        </header>

        <div className="flex-1 relative flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 w-full" viewportRef={scrollViewportRef}>
            <div className="flex flex-col min-h-full justify-end">
              <div className="max-w-4xl mx-auto w-full py-12 px-4 space-y-12">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-10">
                    <div className="animate-in fade-in zoom-in-50 duration-1000">
                      <RoboLogo className="scale-150 sm:scale-[2.5]" />
                    </div>
                    <div className="text-center space-y-4">
                      <h1 className="text-6xl sm:text-8xl font-black tracking-tighter italic uppercase bg-gradient-to-b from-white to-zinc-600 bg-clip-text text-transparent animate-in slide-in-from-bottom-8 duration-1000">
                        ROBO MASTER
                      </h1>
                      <p className="text-xs text-zinc-500 font-bold tracking-[0.4em] uppercase italic animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
                        Ask anything or professional command
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div key={i} className={cn("flex gap-4 group", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-lg", 
                        msg.role === 'user' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/30 text-primary")}>
                        {msg.role === 'user' ? (
                          <Avatar className="w-full h-full rounded-[inherit]">
                            <AvatarImage src={firebaseUser?.photoURL || undefined} />
                            <AvatarFallback className="font-black bg-zinc-900">{user[0]}</AvatarFallback>
                          </Avatar>
                        ) : <Bot size={24} />}
                      </div>
                      <div className={cn("flex-1 space-y-2 max-w-[85%]", msg.role === 'user' && "text-right")}>
                        {msg.attachmentData && (
                          <img src={msg.attachmentData} className="rounded-2xl max-h-60 w-auto object-cover border border-white/10 ml-auto" alt="Context" />
                        )}
                        <div className={cn("text-base leading-relaxed", msg.role === 'user' ? "text-white font-semibold" : "text-zinc-300")}>
                          {msg.role === 'ai' ? <MessageRenderer content={msg.content} /> : msg.content}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {isLoading && (
                  <div className="flex gap-4 animate-pulse">
                    <div className="w-10 h-10 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center shrink-0">
                      <Cpu size={20} className="text-primary/20" />
                    </div>
                    <div className="flex-1 space-y-2 pt-2">
                        <div className="h-3 bg-white/5 rounded-full w-3/4"></div>
                        <div className="h-3 bg-white/5 rounded-full w-1/2"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>

        <div className="w-full bg-gradient-to-t from-black via-black/95 to-transparent pt-8 pb-6 shrink-0 z-30">
          <div className="max-w-4xl mx-auto px-4 space-y-6">
            <div className="relative group">
              <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="relative bg-zinc-900/50 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-2 flex items-center gap-2 shadow-2xl">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 w-10 rounded-full text-zinc-500 hover:text-white"
                  disabled={isLoading}
                >
                  <Paperclip size={20} />
                </Button>
                <input type="file" ref={fileInputRef} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if(file) {
                    const reader = new FileReader();
                    reader.onload = (le) => setAttachment({ name: file.name, data: le.target?.result as string });
                    reader.readAsDataURL(file);
                  }
                }} className="hidden" accept="image/*" />
                
                <Input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Send a command to Robo Master..."
                  className="bg-transparent border-none text-base sm:text-xl font-medium focus-visible:ring-0 placeholder:text-zinc-700 h-12"
                  disabled={isLoading}
                />

                <Button 
                    type="submit" 
                    disabled={(!input.trim() && !attachment) || isLoading}
                    className="h-10 w-10 sm:w-12 sm:h-12 rounded-full bg-primary text-black hover:bg-white shadow-xl shadow-primary/20 transition-all flex items-center justify-center shrink-0"
                >
                  <Send size={20} className="ml-0.5" />
                </Button>
              </form>
            </div>

            <div className="flex items-center justify-center gap-3 py-2">
               <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => {
                    if (isPremium) {
                        setIsExpertMode(!isExpertMode);
                        toast({ title: `Expert Mode ${!isExpertMode ? 'On' : 'Off'}` });
                    } else {
                        toast({ variant: "destructive", title: "Premium Feature", description: "Upgrade to unlock Expert Coding mode." });
                    }
                  }}
                  className={cn("rounded-2xl border-2 px-6 h-10 gap-2 font-black uppercase italic text-xs tracking-widest transition-all", 
                      isExpertMode ? "bg-primary/20 border-primary text-primary" : "border-white/5 text-zinc-600 hover:border-white/20 hover:text-white")}
               >
                  <Code2 size={16} />
                  Expert Coding
                  {!isPremium && <Lock size={12} className="opacity-30 ml-2" />}
               </Button>
               <Button variant="ghost" size="sm" className="rounded-2xl border-2 border-white/5 text-zinc-700 hover:text-white h-10 px-4"><SlidersHorizontal size={18} /></Button>
            </div>
          </div>
        </div>

        <footer className="w-full py-2 bg-black border-t border-white/5 flex items-center justify-between px-6 text-[8px] text-zinc-800 uppercase tracking-[0.3em] font-black shrink-0">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                    <div className="h-1 w-1 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-zinc-600">SYSTEM STATUS: OPTIMAL</span>
                </div>
            </div>
            <div className="flex items-center gap-6">
                <span className="hidden lg:inline text-zinc-900">ROBO MASTER ENGINE © 2024</span>
            </div>
        </footer>
      </main>
    </div>
  );
}
