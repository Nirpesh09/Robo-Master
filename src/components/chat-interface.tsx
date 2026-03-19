"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { 
  Send, Bot, Paperclip, X, Cog, BadgeCheck, Star, Copy, Check, LogOut, Lock,
  LayoutGrid, MessageSquare, History, Search, ChevronDown, Share2, Bookmark, MoreVertical,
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
  DialogDescription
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

const BlueTick = () => (
  <BadgeCheck className="ml-1.5 inline-block h-5 w-5 fill-primary text-primary-foreground" />
);

const GreenTick = () => (
  <BadgeCheck className="ml-1.5 inline-block h-5 w-5 fill-green-500 text-white" />
);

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
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);
  const [dailyCount, setDailyCount] = useState(0);
  const [isLimitReached, setIsLimitReached] = useState(false);
  const [premiumGrantUsername, setPremiumGrantUsername] = useState("");
  const [premiumRevokeUsername, setPremiumRevokeUsername] = useState("");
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
      setOldPassword("");
      setNewPassword("");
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
    <div className="flex h-screen w-full bg-black text-white overflow-hidden">
      {/* Left Sidebar */}
      <aside className="hidden md:flex w-16 flex-col items-center py-6 border-r border-white/5 space-y-8">
        <div className="p-2 bg-primary/10 rounded-xl text-primary">
          <Bot size={28} />
        </div>
        <nav className="flex flex-col space-y-6 text-zinc-500">
          <Button variant="ghost" size="icon" className="hover:text-white"><LayoutGrid size={22} /></Button>
          <Button variant="ghost" size="icon" className="text-white bg-white/5"><MessageSquare size={22} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white"><History size={22} /></Button>
          <Button variant="ghost" size="icon" className="hover:text-white"><Search size={22} /></Button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative">
        {/* Top Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tighter">ROBO MASTER AI</span>
            <ChevronDown size={16} className="text-zinc-500" />
          </div>

          <div className="hidden lg:flex items-center space-x-8 text-sm font-medium text-zinc-400">
            <a href="#" className="hover:text-white transition-colors">About</a>
            <a href="#" className="hover:text-white transition-colors">Pricing</a>
            <a href="#" className="hover:text-white transition-colors">Features</a>
            <a href="#" className="hover:text-white transition-colors">API</a>
            <a href="#" className="hover:text-white transition-colors">Releases</a>
            <a href="#" className="hover:text-white transition-colors">VSCode</a>
            <Button variant="outline" className="h-8 rounded-full border-white/20 bg-transparent text-white hover:bg-white/10 px-6">Upgrade</Button>
          </div>

          <div className="flex items-center gap-3">
            <Share2 size={18} className="text-zinc-400 hover:text-white cursor-pointer" />
            <Bookmark size={18} className="text-zinc-400 hover:text-white cursor-pointer" />
            <div className="flex items-center gap-1 ml-4">
                <ThemeToggle />
                <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
                <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-white">
                    <Cog size={20} />
                    </Button>
                </DialogTrigger>
                <DialogContent className="bg-[#0a0a0a] border-white/10 text-white max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                    <DialogTitle>Settings</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 py-4">
                        <section className="space-y-4">
                            <Label>Profile Picture</Label>
                            <div className="flex items-center gap-4">
                                <Avatar className="h-20 w-20 border border-white/10">
                                    <AvatarImage src={settings_newProfileIcon || undefined} />
                                    <AvatarFallback>{user[0]}</AvatarFallback>
                                </Avatar>
                                <Input type="file" onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if(file) {
                                        const reader = new FileReader();
                                        reader.onload = (le) => setSettings_newProfileIcon(le.target?.result as string);
                                        reader.readAsDataURL(file);
                                    }
                                }} className="bg-white/5 border-white/10" />
                            </div>
                        </section>
                        <Separator className="bg-white/5" />
                        <section className="space-y-4">
                            <Label>Subscription</Label>
                            {isPremium ? (
                                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-2 text-green-500">
                                    <Star size={18} fill="currentColor" />
                                    <span>Premium Active</span>
                                </div>
                            ) : (
                                <Button onClick={() => toast({ title: "Contact: parulnirpesh@gmail.com" })} className="w-full bg-primary text-black font-bold">Get Premium for ₹98</Button>
                            )}
                        </section>
                        {user.toLowerCase() === 'nirpesh' && (
                            <section className="space-y-4 pt-4">
                                <Label className="text-primary uppercase tracking-widest text-xs font-bold">Admin Controls</Label>
                                <div className="space-y-2">
                                    <Input placeholder="Username to grant" value={premiumGrantUsername} onChange={e => setPremiumGrantUsername(e.target.value)} className="bg-white/5 border-white/10" />
                                    <Button onClick={() => {
                                        const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
                                        const up = profiles[premiumGrantUsername] || {};
                                        up.isPremium = true;
                                        profiles[premiumGrantUsername] = up;
                                        localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));
                                        toast({ title: "Premium Granted!" });
                                    }} className="w-full">Grant Premium</Button>
                                </div>
                            </section>
                        )}
                    </div>
                    <DialogFooter className="flex-col sm:flex-row gap-2">
                        <Button variant="ghost" onClick={onLogout} className="text-red-500 hover:bg-red-500/10 hover:text-red-500">Log Out</Button>
                        <Button onClick={handleSaveSettings}>Save Changes</Button>
                    </DialogFooter>
                </DialogContent>
                </Dialog>
                <Button variant="ghost" size="icon" onClick={onLogout} className="text-zinc-400 hover:text-white"><LogOut size={20} /></Button>
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <ScrollArea className="flex-1 px-4 lg:px-0" viewportRef={scrollViewportRef}>
          <div className="max-w-4xl mx-auto py-12 space-y-12">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center pt-24 space-y-6 opacity-0 animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-forwards">
                <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                   <Bot size={80} className="text-white" />
                </div>
                <h1 className="text-4xl font-bold tracking-tight">ROBO MASTER AI</h1>
                <p className="text-zinc-500 text-center max-w-sm">How can I help you build today?</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={cn("flex gap-6 group", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border", 
                    msg.role === 'user' ? "bg-white/5 border-white/10" : "bg-primary/10 border-primary/20 text-primary")}>
                    {msg.role === 'user' ? <Avatar className="w-full h-full"><AvatarImage src={profileIcon || undefined} /><AvatarFallback>{user[0]}</AvatarFallback></Avatar> : <Bot size={22} />}
                  </div>
                  <div className={cn("flex-1 space-y-4 max-w-3xl", msg.role === 'user' && "text-right")}>
                    {msg.attachmentData && <img src={msg.attachmentData} className="rounded-2xl max-h-80 object-cover shadow-2xl border border-white/10" alt="attached" />}
                    <div className={cn("text-lg", msg.role === 'user' ? "text-white font-medium" : "text-zinc-300")}>
                      {msg.role === 'ai' ? <MessageRenderer content={msg.content} /> : msg.content}
                    </div>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex gap-6 animate-pulse">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center"><Bot size={22} className="text-zinc-600" /></div>
                <div className="flex-1 space-y-3 pt-2">
                    <div className="h-4 bg-white/5 rounded w-3/4"></div>
                    <div className="h-4 bg-white/5 rounded w-1/2"></div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Bottom Input Area */}
        <div className="w-full max-w-4xl mx-auto px-4 pb-8 space-y-6">
          <div className="relative group">
            <div className="absolute inset-0 bg-primary/20 blur-3xl opacity-0 group-focus-within:opacity-30 transition-opacity pointer-events-none"></div>
            <form onSubmit={e => { e.preventDefault(); handleSend(); }} className="relative bg-[#0d0d0d] border border-white/10 rounded-[2rem] p-2 flex items-center gap-2 shadow-2xl">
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
              <input type="file" ref={fileInputRef} onChange={handleAttachmentFileChange} className="hidden" accept="image/*" />
              
              <Input 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Message Robo Master..."
                className="bg-transparent border-none text-lg focus-visible:ring-0 placeholder:text-zinc-600 h-12"
                disabled={isLoading || isLimitReached}
              />

              <div className="flex items-center gap-2 px-2">
                <Button variant="ghost" size="sm" className="hidden sm:flex text-zinc-500 hover:text-white text-xs gap-1.5 rounded-full border border-white/5 h-8">
                  Select Models <ChevronDown size={14} />
                </Button>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full text-zinc-500 hover:text-white">
                  <Mic size={20} />
                </Button>
                <Button 
                    type="submit" 
                    disabled={(!input.trim() && !attachment) || isLoading || isLimitReached}
                    className="h-10 w-10 rounded-full bg-white text-black hover:bg-zinc-200"
                >
                  <Send size={18} />
                </Button>
              </div>
            </form>
          </div>

          {/* Action Pills */}
          <div className="flex flex-wrap items-center justify-center gap-3">
             <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleExpertModeToggle}
                className={cn("rounded-full border px-4 h-9 gap-2 transition-all", 
                    isExpertMode ? "bg-primary/10 border-primary text-primary" : "border-white/10 text-zinc-400 hover:border-white/20")}
             >
                <Code2 size={16} />
                Expert Coding
                {!isPremium && <Lock size={12} />}
             </Button>
             <Button variant="ghost" size="sm" className="rounded-full border border-white/10 text-zinc-400 h-9 gap-2 hover:border-white/20"><Terminal size={16} /> CLI</Button>
             <Button variant="ghost" size="sm" className="rounded-full border border-white/10 text-zinc-400 h-9 gap-2 hover:border-white/20"><Monitor size={16} /> Desktop</Button>
             <Button variant="ghost" size="sm" className="rounded-full border border-white/10 text-zinc-400 h-9 gap-2 hover:border-white/20"><Globe size={16} /> Web</Button>
             <Button variant="ghost" size="sm" className="rounded-full border border-white/10 text-zinc-400 h-9 gap-2 hover:border-white/20"><FileCode size={16} /> IDE</Button>
             <Button variant="ghost" size="sm" className="rounded-full border border-white/10 text-zinc-400 h-9 gap-2 hover:border-white/20"><SlidersHorizontal size={16} /> Custom</Button>
          </div>
        </div>

        {/* Sticky Footer Info */}
        <footer className="w-full py-3 border-t border-white/5 flex items-center justify-between px-6 text-[10px] text-zinc-600 uppercase tracking-widest font-bold bg-black/50 backdrop-blur-md">
            <div className="flex items-center gap-3">
                <span className="bg-white/10 px-2 py-0.5 rounded text-white">New</span>
                <span>System updated to Robo v2.5. Upgrade for 10x speed.</span>
            </div>
            <div className="flex items-center gap-4">
                <a href="#" className="hover:text-white">Terms</a>
                <a href="#" className="hover:text-white">Privacy</a>
                <span className="text-zinc-800">By using RoboMaster you agree to our policies.</span>
            </div>
        </footer>
      </main>
    </div>
  );
}
