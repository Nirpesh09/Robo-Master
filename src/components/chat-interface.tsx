
"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { 
  Send, Bot, Paperclip, Cog, BadgeCheck, Star, LogOut, 
  MessageSquare, LayoutGrid, History, Code2, Lock, Cpu, 
  ShieldCheck, UserCog, Zap, Trash2, Smartphone, 
  CreditCard, Upload, CheckCircle2, XCircle, ExternalLink,
  Eye, ShieldAlert, Fingerprint
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { useAuth, useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { signOut } from "firebase/auth";
import { doc, updateDoc, collection, query, where, DocumentData } from "firebase/firestore";
import { updateDocumentNonBlocking } from "@/firebase/non-blocking-updates";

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
  const [paymentProof, setPaymentProof] = useState<string | null>(null);
  
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const paymentInputRef = useRef<HTMLInputElement>(null);
  
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const { user: firebaseUser } = useUser();

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPremiumDialogOpen, setIsPremiumDialogOpen] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);

  // Load user profile for premium status
  const userProfileRef = useMemoFirebase(() => firebaseUser ? doc(db, "userProfiles", firebaseUser.uid) : null, [db, firebaseUser]);
  const { data: profile } = useDoc(userProfileRef);

  const isAdmin = firebaseUser?.email === 'parulnirpesh@gmail.com';
  const isPremium = isAdmin || profile?.isPremium === true;

  // Admin Query: Users who requested premium
  const premiumRequestsQuery = useMemoFirebase(() => {
      if (!isAdmin) return null;
      return query(collection(db, "userProfiles"), where("isPremiumRequested", "==", true));
  }, [db, isAdmin]);
  const { data: premiumRequests } = useCollection(premiumRequestsQuery);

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
    toast({ title: "Session Terminated", description: "Safe travels, Creator." });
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

  const initiatePayment = () => {
    const upiLink = `upi://pay?pa=740498744@upi&pn=RoboMasterAI&am=16&cu=INR&tn=NeuralUpgrade`;
    window.location.href = upiLink;
    toast({
        title: "Redirection Initialized",
        description: "Opening payment app. Complete the ₹16 transaction."
    });
  };

  const handleRequestPremium = async () => {
      if (!firebaseUser || !paymentProof) return;
      
      updateDocumentNonBlocking(doc(db, "userProfiles", firebaseUser.uid), {
          isPremiumRequested: true,
          paymentScreenshot: paymentProof
      });
      
      toast({
          title: "Protocol Initiated",
          description: "Payment proof uploaded. The Master Creator will review your link soon."
      });
      setIsPremiumDialogOpen(false);
  };

  const handleAdminAction = (userId: string, approve: boolean) => {
      updateDocumentNonBlocking(doc(db, "userProfiles", userId), {
          isPremium: approve,
          isPremiumRequested: false
      });
      toast({
          title: approve ? "Premium Authorized" : "Request Declined",
          description: `User ${userId} status updated.`
      });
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
        {/* Header */}
        <header className="flex items-center justify-between px-4 sm:px-8 py-4 sm:py-6 bg-black/50 backdrop-blur-3xl z-40 shrink-0 border-b border-white/5">
          <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-black tracking-tighter uppercase italic leading-none bg-gradient-to-r from-primary to-white bg-clip-text text-transparent">ROBO MASTER AI</span>
              <span className="text-[8px] sm:text-[9px] text-zinc-600 font-bold tracking-[0.4em] uppercase mt-1">Neural Core v3.0</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            {!isPremium && (
                <Dialog open={isPremiumDialogOpen} onOpenChange={setIsPremiumDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="h-10 px-3 sm:px-6 rounded-xl bg-primary/10 border border-primary/30 text-primary font-black uppercase italic tracking-widest text-[9px] sm:text-[10px] gap-2 hover:bg-primary hover:text-black transition-all group">
                           <Star size={14} className="group-hover:animate-spin" fill="currentColor" /> Upgrade to Premium
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-950 border-white/10 text-white rounded-[2.5rem] w-[95vw] sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="text-2xl font-black italic uppercase text-primary">Upgrade to Premium</DialogTitle>
                            <DialogDescription className="text-zinc-500 font-bold uppercase tracking-widest text-[10px]">Establish a permanent high-tier neural link</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-6 py-4">
                            <div className="p-6 bg-white/5 rounded-3xl border border-white/10 space-y-4 text-center">
                                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Transaction Protocol</p>
                                <div className="text-3xl font-black italic tracking-tighter text-white uppercase">Amount: ₹16.00</div>
                                <Button 
                                    onClick={initiatePayment}
                                    className="w-full h-14 bg-white text-black font-black uppercase italic tracking-widest rounded-2xl hover:bg-primary transition-all gap-3 shadow-xl shadow-white/5"
                                >
                                    <Smartphone size={20} /> Open Payment App
                                </Button>
                                <p className="text-[9px] text-zinc-600 uppercase font-bold">Supported: GPay, PhonePe, Paytm, UPI</p>
                            </div>
                            
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Verification Screenshot</p>
                                    {paymentProof && <span className="text-[8px] font-black text-green-500 uppercase tracking-widest">Ready to upload</span>}
                                </div>
                                <div 
                                    onClick={() => paymentInputRef.current?.click()}
                                    className={cn("h-40 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all group relative overflow-hidden",
                                        paymentProof ? "border-green-500/50 bg-green-500/5" : "border-white/10 hover:bg-white/5 hover:border-primary/50")}
                                >
                                    {paymentProof ? (
                                        <div className="flex flex-col items-center gap-2">
                                            <CheckCircle2 size={32} className="text-green-500" />
                                            <span className="text-[10px] font-black uppercase tracking-widest text-green-500">Screenshot Loaded</span>
                                            <img src={paymentProof} className="absolute inset-0 w-full h-full object-cover opacity-10 pointer-events-none" alt="Preview" />
                                        </div>
                                    ) : (
                                        <>
                                            <Upload className="text-zinc-700 group-hover:text-primary transition-colors" size={32} />
                                            <span className="text-[10px] font-black uppercase text-zinc-700 tracking-widest">Select Image from Device</span>
                                        </>
                                    )}
                                </div>
                                <input 
                                    type="file" 
                                    ref={paymentInputRef} 
                                    className="hidden" 
                                    accept="image/*" 
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onload = (re) => setPaymentProof(re.target?.result as string);
                                            reader.readAsDataURL(file);
                                        }
                                    }}
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button 
                                onClick={handleRequestPremium} 
                                disabled={!paymentProof}
                                className="w-full h-14 bg-primary text-black font-black uppercase italic tracking-widest rounded-2xl hover:scale-[1.02] transition-transform shadow-2xl shadow-primary/20"
                            >
                                Submit to Master Creator
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
            
            <ThemeToggle className="text-zinc-500 hover:text-white transition-colors" />
            
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 text-zinc-400 hover:text-white hover:bg-white/5 border border-white/10 rounded-xl">
                  <Cog size={22} />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-[#080808] border-white/10 text-white w-[95vw] sm:max-w-md shadow-[0_0_100px_rgba(0,0,0,0.8)] rounded-[2.5rem] p-6 sm:p-8">
                <DialogHeader className="space-y-4">
                  <DialogTitle className="text-3xl font-black uppercase italic tracking-tighter text-primary leading-none">Configuration</DialogTitle>
                </DialogHeader>
                <div className="space-y-6 py-6 max-h-[60vh] overflow-y-auto pr-2 scrollbar-hide">
                    {/* User Profile Card */}
                    <div className="flex items-center gap-4 p-5 rounded-3xl bg-white/5 border border-white/10">
                        <Avatar className="h-16 w-16 border-2 border-primary/20 p-1">
                            <AvatarImage src={firebaseUser?.photoURL || undefined} className="rounded-full" />
                            <AvatarFallback className="font-black bg-zinc-900 text-primary">{user[0]}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                            <p className="font-black italic uppercase text-lg text-white truncate">{isAdmin ? "SYSTEM CREATOR" : user}</p>
                            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest truncate">{firebaseUser?.email}</p>
                        </div>
                    </div>
                    
                    {/* Status Badge */}
                    <div className={cn("p-4 border rounded-2xl flex items-center justify-between", 
                        isPremium ? "bg-primary/10 border-primary/20" : "bg-white/5 border-white/10")}>
                        <div className="flex items-center gap-3">
                            {isPremium ? <Star className="text-primary h-5 w-5 animate-pulse" fill="currentColor" /> : <ShieldCheck className="text-zinc-600 h-5 w-5" />}
                            <p className={cn("font-black italic uppercase text-[11px] sm:text-xs tracking-wider", isPremium ? "text-primary" : "text-zinc-600")}>
                                {isPremium ? "Premium Status: Active" : "Standard Operator"}
                            </p>
                        </div>
                        {isPremium && <BadgeCheck className="text-primary h-6 w-6" />}
                    </div>

                    {/* Admin Panel (MASTER CREATOR ONLY) */}
                    {isAdmin && (
                        <div className="space-y-4 p-5 bg-zinc-950/80 border-2 border-primary/30 rounded-3xl shadow-xl">
                            <div className="flex items-center gap-2 mb-2">
                                <UserCog className="text-primary h-5 w-5" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary italic">Creator Control Center</p>
                            </div>
                            
                            {/* Premium Management */}
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <p className="text-[10px] font-black uppercase text-zinc-500 tracking-widest">Neural Upgrade Requests</p>
                                    <span className="bg-primary/20 text-primary text-[10px] font-black px-2 py-0.5 rounded-full">{premiumRequests?.length || 0}</span>
                                </div>
                                <div className="space-y-3">
                                    {premiumRequests && premiumRequests.length > 0 ? (
                                        premiumRequests.map((req) => (
                                            <div key={req.id} className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                                                <div className="flex justify-between items-start">
                                                    <div className="min-w-0">
                                                        <span className="text-[11px] font-black text-white block truncate uppercase italic">{req.username}</span>
                                                        <span className="text-[9px] font-bold text-zinc-600 truncate block">{req.email}</span>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button 
                                                            onClick={() => handleAdminAction(req.id, true)}
                                                            className="h-9 w-9 rounded-xl bg-green-500 text-black hover:bg-white p-0 shadow-lg shadow-green-500/20"
                                                        >
                                                            <CheckCircle2 size={18} />
                                                        </Button>
                                                        <Button 
                                                            onClick={() => handleAdminAction(req.id, false)}
                                                            className="h-9 w-9 rounded-xl bg-red-500 text-white hover:bg-white hover:text-black p-0 shadow-lg shadow-red-500/20"
                                                        >
                                                            <XCircle size={18} />
                                                        </Button>
                                                    </div>
                                                </div>
                                                {req.paymentScreenshot && (
                                                    <Dialog>
                                                        <DialogTrigger asChild>
                                                            <div className="cursor-pointer group relative rounded-xl overflow-hidden aspect-video border border-white/10">
                                                                <img src={req.paymentScreenshot} alt="Proof" className="w-full h-full object-cover transition-all group-hover:scale-110" />
                                                                <div className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <div className="flex items-center gap-2 text-white">
                                                                        <Eye size={16} />
                                                                        <span className="text-[10px] font-black uppercase tracking-widest">Verify Proof</span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </DialogTrigger>
                                                        <DialogContent className="max-w-2xl bg-black border-none p-0 overflow-hidden rounded-[2rem]">
                                                            <img src={req.paymentScreenshot} alt="Proof Full" className="w-full h-auto" />
                                                            <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-md p-3 rounded-2xl border border-white/10">
                                                                <p className="text-[10px] font-black text-white uppercase tracking-widest">{req.username}</p>
                                                                <p className="text-[8px] text-zinc-400 font-bold">{req.email}</p>
                                                            </div>
                                                        </DialogContent>
                                                    </Dialog>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-8 bg-white/5 rounded-2xl border border-dashed border-white/10">
                                            <ShieldAlert size={24} className="mx-auto text-zinc-800 mb-2" />
                                            <p className="text-[10px] text-zinc-700 font-black uppercase tracking-[0.3em] italic">No pending upgrades</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <Button variant="outline" className="w-full h-12 rounded-xl border-white/10 text-[10px] font-black uppercase tracking-widest gap-2 hover:bg-primary hover:text-black transition-all">
                                <Zap size={16} className="text-primary" /> Global Diagnostics
                            </Button>
                        </div>
                    )}
                </div>
                <DialogFooter className="flex flex-row gap-3 pt-4">
                    <Button variant="ghost" onClick={handleLogout} className="flex-1 text-red-500 hover:bg-red-500/10 font-black uppercase tracking-widest rounded-xl text-[10px] h-12">Session End</Button>
                    <Button onClick={() => setIsSettingsOpen(false)} className="flex-1 bg-white text-black font-black uppercase italic tracking-widest rounded-xl text-[10px] h-12 hover:scale-105 transition-transform">Dismiss</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button variant="ghost" size="icon" onClick={handleLogout} className="h-10 w-10 text-red-500 hover:bg-red-500/10 rounded-xl border border-red-500/20">
              <LogOut size={22} />
            </Button>
          </div>
        </header>

        {/* Chat Area */}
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

        {/* Input Bar */}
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
                        setIsPremiumDialogOpen(true);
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
            </div>
            <div className="flex items-center gap-6">
                <span className="hidden sm:inline text-zinc-800">ROBO MASTER ENGINE © 2024 // POWERED BY NIRPESH</span>
            </div>
        </footer>
      </main>
    </div>
  );
}
