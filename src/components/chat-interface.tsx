"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { 
  Send, Bot, Paperclip, X, Cog, BadgeCheck, Star, Copy, Check, LogOut, Lock,
  LayoutGrid, MessageSquare, History, Search, ChevronDown, Share2, Bookmark, 
  Terminal, Code2, Monitor, Globe, FileCode, SlidersHorizontal, Mic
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

interface ChatInterfaceProps {
  user: string;
  onLogout: () => void;
}

interface Message {
  role: "user" | "ai";
  content: string;
  attachmentData?: string;
}

const CodeBlock = ({ code, language }: { code: string; language?: string }) => {
    const [copied, setCopied] = useState(false);
    const { toast } = useToast();

    const handleCopy = () => {
        navigator.clipboard.writeText(code).then(() => {
            setCopied(true);
            toast({ title: "Code copied to clipboard!" });
            setTimeout(() => setCopied(false), 2000);
        }).catch(() => {
            toast({ variant: "destructive", title: "Failed to copy code." });
        });
    };

    return (
        <div className="my-4 rounded-xl bg-[#0d1117] border border-white/10 font-code text-white/90 overflow-hidden shadow-xl">
            <div className="flex items-center justify-between bg-zinc-800/50 px-4 py-2 text-xs border-b border-white/5">
                <span className="text-zinc-400 uppercase tracking-wider font-semibold">{language || 'code'}</span>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-zinc-400 hover:bg-zinc-700 hover:text-white" onClick={handleCopy}>
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    <span className="sr-only">Copy code</span>
                </Button>
            </div>
            <pre className="overflow-x-auto p-4 text-sm leading-relaxed">
                <code>{code}</code>
            </pre>
        </div>
    );
};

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
            
            const code = codeBlock.trim();
            return <CodeBlock key={index} code={code} language={language} />;
          }
          return <p key={index} className="whitespace-pre-wrap leading-relaxed opacity-90">{part}</p>;
        })}
      </div>
    );
};

const DAILY_MESSAGE_LIMIT = 25;

export function ChatInterface({ user, onLogout }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [profileIcon, setProfileIcon] = useState<string | null>(null);
  const [emoji, setEmoji] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);
  const [dailyCount, setDailyCount] = useState(0);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const [premiumGrantUsername, setPremiumGrantUsername] = useState("");
  const [settings_newProfileIcon, setSettings_newProfileIcon] = useState<string | null>(null);
  const [settings_newEmoji, setSettings_newEmoji] = useState<string | null>(null);

  useEffect(() => {
    try {
      const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
      const userProfile = profiles[user];
      if (user.toLowerCase() === 'nirpesh') setIsPremium(true);

      if (userProfile) {
        setProfileIcon(userProfile.profileIcon || null);
        if (user.toLowerCase() !== 'nirpesh') setIsPremium(userProfile.isPremium || false);
        if (user.toLowerCase() === 'nirpesh') setEmoji(userProfile.emoji || '👑');
      } else if (user.toLowerCase() === 'nirpesh') {
        setEmoji('👑');
      }
    } catch (error) {
      console.error("Failed to parse user profiles", error);
    }
  }, [user]);

  useEffect(() => {
    if (user === 'Guest' || isPremium || user.toLowerCase() === 'nirpesh') {
        setIsLimitReached(false);
        return;
    }
    try {
        const counts = JSON.parse(localStorage.getItem("roboUserMessageCounts") || "{}");
        const userCount = counts[user];
        const today = new Date().toISOString().split('T')[0];

        if (userCount && userCount.date === today) {
            setDailyCount(userCount.count);
            if (userCount.count >= DAILY_MESSAGE_LIMIT) setIsLimitReached(true);
        } else {
            counts[user] = { count: 0, date: today };
            localStorage.setItem("roboUserMessageCounts", JSON.stringify(counts));
            setDailyCount(0);
            setIsLimitReached(false);
        }
    } catch (error) {
        console.error("Failed to process message counts", error);
    }
  }, [user, isPremium]);

  useEffect(() => {
    if (isSettingsOpen) {
      setSettings_newProfileIcon(profileIcon);
      if (user.toLowerCase() === 'nirpesh') setSettings_newEmoji(emoji);
    }
  }, [isSettingsOpen, profileIcon, emoji, user]);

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

  const handleAttachmentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) {
        toast({ variant: "destructive", title: "File too large", description: "Image must be smaller than 4MB." });
        return;
      }
      const reader = new FileReader();
      reader.onload = (le) => setAttachment({ name: file.name, data: le.target?.result as string });
      reader.readAsDataURL(file);
    }
  };
  
  const handleSend = async () => {
    if (isLimitReached) {
        toast({ variant: "destructive", title: "Limit Reached", description: `Daily limit of ${DAILY_MESSAGE_LIMIT} messages reached.` });
        return;
    }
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

    if (!isPremium && user.toLowerCase() !== 'nirpesh' && user !== 'Guest') {
        const today = new Date().toISOString().split('T')[0];
        const newCount = dailyCount + 1;
        try {
            const counts = JSON.parse(localStorage.getItem("roboUserMessageCounts") || "{}");
            counts[user] = { count: newCount, date: today };
            localStorage.setItem("roboUserMessageCounts", JSON.stringify(counts));
            setDailyCount(newCount);
            if (newCount >= DAILY_MESSAGE_LIMIT) setIsLimitReached(true);
        } catch (error) { console.error(error); }
    }
  };

  const handleSaveSettings = () => {
    if (user === 'Guest') return;
    const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
    const userProfile = profiles[user] || {};
    userProfile.profileIcon = settings_newProfileIcon;
    if (user.toLowerCase() === 'nirpesh') userProfile.emoji = settings_newEmoji;
    profiles[user] = userProfile;
    localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));
    setProfileIcon(settings_newProfileIcon);
    if (user.toLowerCase() === 'nirpesh') setEmoji(settings_newEmoji);
    setIsSettingsOpen(false);
    toast({ title: "Settings Saved" });
  };

  const handleExpertModeToggle = () => {
    if (user === 'Guest') {
        toast({ variant: "destructive", title: "Sign Up Required", description: "Please sign up to use Expert Mode." });
        return;
    }
    if (isPremium) {
        setIsExpertMode(!isExpertMode);
        toast({ title: `Expert Mode ${!isExpertMode ? 'On' : 'Off'}` });
    } else {
        toast({ variant: "destructive", title: "Premium Feature", description: "Upgrade to unlock Expert Coding mode." });
    }
  };

  return (
    <div className="flex h-screen w-full bg-black text-white overflow-hidden font-body">
      {/* Left Sidebar - Hidden on smaller screens */}
      <aside className="hidden md:flex w-16 lg:w-20 flex-col items-center py-8 border-r border-white/5 space-y-10 shrink-0">
        <div className="p-3 bg-primary/10 rounded-2xl text-primary animate-pulse">
          <Bot size={32} />
        </div>
        <nav className="flex flex-col space-y-8 text-zinc-500">
          <Button variant="ghost" size="icon" className="hover:text-white transition-colors"><LayoutGrid size={24} /></Button>
          <Button variant="ghost" size="icon" className="text-white bg-white/5 shadow-inner"><MessageSquare size={24} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white transition-colors"><History size={24} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white transition-colors"><Search size={24} /></Button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-6 border-b border-white/5 bg-black/50 backdrop-blur-xl z-20 shrink-0">
          <div className="flex items-center gap-3">
            <div className="md:hidden p-2 bg-primary/10 rounded-lg text-primary">
              <Bot size={20} />
            </div>
            <span className="text-base sm:text-xl font-black tracking-tighter uppercase italic">ROBO MASTER AI</span>
            <ChevronDown size={16} className="text-zinc-500" />
          </div>

          <div className="hidden lg:flex items-center space-x-10 text-xs font-bold uppercase tracking-widest text-zinc-500">
            <a href="#" className="hover:text-white transition-all">About</a>
            <a href="#" className="hover:text-white transition-all">Pricing</a>
            <a href="#" className="hover:text-white transition-all">Features</a>
            <Button variant="outline" className="h-9 rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 px-6 font-bold uppercase tracking-tighter">Upgrade</Button>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <ThemeToggle className="text-zinc-400 hover:text-white" />
            
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-400 hover:text-white hover:bg-white/5">
                  <Cog size={22} />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#0a0a0a] border-white/10 text-white max-h-[90vh] overflow-y-auto w-[95vw] sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black uppercase italic">User Settings</DialogTitle>
                </DialogHeader>
                <div className="space-y-8 py-6">
                    <section className="space-y-4">
                        <Label className="text-zinc-500 uppercase tracking-widest text-[10px] font-black">Identity</Label>
                        <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-3xl bg-white/5 border border-white/10">
                            <Avatar className="h-24 w-24 border-2 border-primary/20 shadow-2xl">
                                <AvatarImage src={settings_newProfileIcon || undefined} />
                                <AvatarFallback className="text-3xl font-black">{user[0]}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-3 w-full">
                                <Label htmlFor="pfp-upload" className="block text-sm text-zinc-400 cursor-pointer hover:text-white transition-colors">Change Profile Picture</Label>
                                <Input id="pfp-upload" type="file" onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if(file) {
                                        const reader = new FileReader();
                                        reader.onload = (le) => setSettings_newProfileIcon(le.target?.result as string);
                                        reader.readAsDataURL(file);
                                    }
                                }} className="bg-black/40 border-white/10 rounded-xl" />
                            </div>
                        </div>
                    </section>
                    
                    <Separator className="bg-white/5" />
                    
                    <section className="space-y-4">
                        <Label className="text-zinc-500 uppercase tracking-widest text-[10px] font-black">Plan & Billing</Label>
                        {isPremium ? (
                            <div className="p-5 bg-primary/10 border border-primary/20 rounded-3xl flex items-center justify-between">
                                <div className="flex items-center gap-3 text-primary">
                                    <Star size={24} fill="currentColor" />
                                    <div>
                                        <p className="font-black italic uppercase">Premium Plan Active</p>
                                        <p className="text-[10px] opacity-60">Enjoy limitless AI capabilities</p>
                                    </div>
                                </div>
                                <BadgeCheck className="text-primary h-8 w-8" />
                            </div>
                        ) : (
                            <Button onClick={() => toast({ title: "Email: parulnirpesh@gmail.com" })} className="w-full h-14 bg-white text-black font-black uppercase italic text-lg rounded-2xl hover:bg-zinc-200 transition-all">Get Premium — ₹98</Button>
                        )}
                    </section>

                    {user.toLowerCase() === 'nirpesh' && (
                        <section className="space-y-4 pt-4 p-5 border border-primary/30 rounded-3xl bg-primary/5">
                            <Label className="text-primary uppercase tracking-widest text-[10px] font-black">Nirpesh Admin Control</Label>
                            <div className="space-y-3">
                                <Input placeholder="Grant Premium to Username" value={premiumGrantUsername} onChange={e => setPremiumGrantUsername(e.target.value)} className="bg-black/60 border-primary/20 rounded-xl h-12" />
                                <Button onClick={() => {
                                    if(!premiumGrantUsername) return;
                                    const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
                                    const up = profiles[premiumGrantUsername] || {};
                                    up.isPremium = true;
                                    profiles[premiumGrantUsername] = up;
                                    localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));
                                    toast({ title: "Premium Access Granted!" });
                                    setPremiumGrantUsername("");
                                }} className="w-full h-12 bg-primary text-black font-bold rounded-xl">Initialize Access</Button>
                            </div>
                        </section>
                    )}
                </div>
                <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-4">
                    <Button variant="ghost" onClick={onLogout} className="w-full sm:w-auto h-12 text-red-500 hover:bg-red-500/10 font-bold uppercase tracking-tighter">Sign Out</Button>
                    <Button onClick={handleSaveSettings} className="w-full sm:flex-1 h-12 bg-white text-black font-black uppercase italic tracking-tighter">Save Manifest</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="icon" onClick={onLogout} className="h-10 w-10 text-red-500 hover:bg-red-500/10 hover:text-red-400">
              <LogOut size={22} />
            </Button>
          </div>
        </header>

        {/* Messaging Area */}
        <div className="flex-1 relative flex flex-col overflow-hidden">
          <ScrollArea className="flex-1 w-full" viewportRef={scrollViewportRef}>
            <div className="flex flex-col min-h-full justify-end">
              <div className="max-w-5xl mx-auto w-full py-8 sm:py-16 px-4 sm:px-8 space-y-12 sm:space-y-16">
                {messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 sm:py-40 space-y-8 animate-in fade-in slide-in-from-bottom-10 duration-1000">
                    <div className="relative group">
                      <div className="absolute inset-0 bg-primary/20 blur-3xl group-hover:bg-primary/40 transition-all rounded-full scale-150"></div>
                      <div className="relative p-10 bg-white/5 rounded-[3rem] border border-white/10 backdrop-blur-3xl shadow-2xl">
                        <Bot size={120} className="text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]" />
                      </div>
                    </div>
                    <div className="text-center space-y-3">
                      <h1 className="text-5xl sm:text-7xl font-black tracking-tighter italic uppercase drop-shadow-2xl">ROBO MASTER</h1>
                      <p className="text-zinc-500 text-lg font-medium tracking-wide">Ready for your command. What are we building?</p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div key={i} className={cn("flex gap-4 sm:gap-8 group animate-in fade-in slide-in-from-bottom-4 duration-300", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
                      <div className={cn("w-10 h-10 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 shadow-lg transition-transform hover:scale-105", 
                        msg.role === 'user' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/30 text-primary")}>
                        {msg.role === 'user' ? (
                          <Avatar className="w-full h-full rounded-[inherit]">
                            <AvatarImage src={profileIcon || undefined} />
                            <AvatarFallback className="font-black">{user[0]}</AvatarFallback>
                          </Avatar>
                        ) : <Bot size={28} className="sm:size-32" />}
                      </div>
                      <div className={cn("flex-1 space-y-4 max-w-[85%] sm:max-w-3xl", msg.role === 'user' && "text-right")}>
                        {msg.attachmentData && (
                          <div className={cn("relative inline-block group", msg.role === 'user' ? "ml-auto" : "mr-auto")}>
                            <img src={msg.attachmentData} className="rounded-3xl max-h-96 w-auto object-cover shadow-2xl border border-white/10 transition-transform group-hover:scale-[1.02]" alt="Context" />
                          </div>
                        )}
                        <div className={cn("text-base sm:text-lg leading-relaxed tracking-tight", msg.role === 'user' ? "text-white font-semibold" : "text-zinc-300")}>
                          {msg.role === 'ai' ? <MessageRenderer content={msg.content} /> : msg.content}
                        </div>
                      </div>
                    </div>
                  ))
                )}
                {isLoading && (
                  <div className="flex gap-4 sm:gap-8 animate-pulse items-start">
                    <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl bg-white/5 border-2 border-white/10 flex items-center justify-center shrink-0">
                      <Bot size={28} className="text-zinc-700" />
                    </div>
                    <div className="flex-1 space-y-4 pt-4">
                        <div className="h-4 bg-white/5 rounded-full w-3/4"></div>
                        <div className="h-4 bg-white/5 rounded-full w-1/2"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>

        {/* Bottom Interaction Zone */}
        <div className="w-full bg-gradient-to-t from-black via-black/95 to-transparent pt-8 pb-4 sm:pb-8 shrink-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary/50 to-primary/0 rounded-[3rem] blur-2xl opacity-0 group-focus-within:opacity-20 transition-all duration-500"></div>
              <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="relative bg-zinc-900/80 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-2 flex items-center gap-2 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => fileInputRef.current?.click()}
                  className="h-12 w-12 rounded-full text-zinc-500 hover:text-white hover:bg-white/5 transition-all"
                  disabled={isLoading}
                >
                  <Paperclip size={24} />
                </Button>
                <input type="file" ref={fileInputRef} onChange={handleAttachmentFileChange} className="hidden" accept="image/*" />
                
                <Input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder="Ask Robo Master anything..."
                  className="bg-transparent border-none text-base sm:text-xl font-medium focus-visible:ring-0 placeholder:text-zinc-600 h-14"
                  disabled={isLoading || isLimitReached}
                />

                <div className="flex items-center gap-1 sm:gap-3 px-2">
                  <Button variant="ghost" size="icon" className="h-12 w-12 rounded-full text-zinc-500 hover:text-white transition-all hidden sm:flex">
                    <Mic size={24} />
                  </Button>
                  <Button 
                      type="submit" 
                      disabled={(!input.trim() && !attachment) || isLoading || isLimitReached}
                      className="h-12 w-12 sm:w-14 sm:h-14 rounded-full bg-white text-black hover:bg-primary hover:text-white shadow-xl transition-all active:scale-95 flex items-center justify-center shrink-0"
                  >
                    <Send size={24} className="ml-1" />
                  </Button>
                </div>
              </form>
            </div>

            {/* Quick Actions / Toggles */}
            <div className="flex items-center justify-center flex-wrap gap-2 sm:gap-4 overflow-x-auto no-scrollbar py-2">
               <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={handleExpertModeToggle}
                  className={cn("rounded-2xl border-2 px-6 h-11 gap-3 font-black uppercase italic text-xs tracking-widest transition-all", 
                      isExpertMode ? "bg-primary/20 border-primary text-primary shadow-[0_0_20px_rgba(var(--primary),0.2)]" : "border-white/5 text-zinc-500 hover:border-white/20 hover:text-white")}
               >
                  <Code2 size={18} />
                  Expert Coding
                  {!isPremium && <Lock size={12} className="opacity-50" />}
               </Button>
               
               <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="rounded-2xl border-2 border-white/5 text-zinc-600 hover:text-white h-11 px-6 font-bold uppercase tracking-widest text-[10px]"><Terminal size={16} /> CLI</Button>
                  <Button variant="ghost" size="sm" className="rounded-2xl border-2 border-white/5 text-zinc-600 hover:text-white h-11 px-6 font-bold uppercase tracking-widest text-[10px]"><Globe size={16} /> Web</Button>
                  <Button variant="ghost" size="sm" className="hidden sm:flex rounded-2xl border-2 border-white/5 text-zinc-600 hover:text-white h-11 px-6 font-bold uppercase tracking-widest text-[10px]"><FileCode size={16} /> IDE</Button>
                  <Button variant="ghost" size="sm" className="rounded-2xl border-2 border-white/5 text-zinc-600 hover:text-white h-11 px-4"><SlidersHorizontal size={18} /></Button>
               </div>
            </div>
          </div>
        </div>

        {/* Global Footer Meta */}
        <footer className="w-full py-2 bg-black border-t border-white/5 flex items-center justify-between px-4 sm:px-8 text-[9px] text-zinc-700 uppercase tracking-[0.2em] font-black shrink-0">
            <div className="flex items-center gap-4">
                <span className="text-primary/50">SYSTEM STATUS: OPTIMAL</span>
                <span className="hidden sm:inline">V2.5 LATEST</span>
            </div>
            <div className="flex items-center gap-6">
                <a href="#" className="hover:text-white transition-colors">Privacy</a>
                <a href="#" className="hover:text-white transition-colors">Terms</a>
                <span className="hidden lg:inline text-zinc-900">ROBO MASTER ENGINE © 2024</span>
            </div>
        </footer>
      </main>
    </div>
  );
}
