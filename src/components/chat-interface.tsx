"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { askAI } from "@/app/actions";
import { Send, Bot, Paperclip, X, Cog, BadgeCheck, Star, Copy, Check, LogOut, Lock } from "lucide-react";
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
        <div className="my-2 rounded-md bg-[#0d1117] font-code text-white/90">
            <div className="flex items-center justify-between rounded-t-md bg-zinc-800/70 px-3 py-1.5 text-xs">
                <span className="text-zinc-400">{language || 'code'}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-zinc-400 hover:bg-zinc-700 hover:text-white" onClick={handleCopy}>
                    {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                    <span className="sr-only">Copy code</span>
                </Button>
            </div>
            <pre className="overflow-x-auto p-3 text-sm">
                <code>{code}</code>
            </pre>
        </div>
    );
};

const MessageRenderer = ({ content }: { content: string }) => {
    const parts = content.split(/(```[\s\S]*?```)/g).filter(Boolean);

    return (
      <div>
        {parts.map((part, index) => {
          if (part.startsWith('```')) {
            let codeBlock = part.slice(3, -3);
            let language = '';
            const firstLineEnd = codeBlock.indexOf('\n');

            // Heuristic to check if the first line is a language specifier
            if (firstLineEnd > -1 && !codeBlock.substring(0, firstLineEnd).trim().includes(' ')) {
                language = codeBlock.substring(0, firstLineEnd).trim();
                codeBlock = codeBlock.substring(firstLineEnd + 1);
            }
            
            const code = codeBlock.trim();
            return <CodeBlock key={index} code={code} language={language} />;
          }
          return <p key={index} className="whitespace-pre-wrap">{part}</p>;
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

  // Settings State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [profileIcon, setProfileIcon] = useState<string | null>(null);
  const [emoji, setEmoji] = useState<string | null>(null);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isPremium, setIsPremium] = useState(false);
  const [isExpertMode, setIsExpertMode] = useState(false);

  // Daily Limit state
  const [dailyCount, setDailyCount] = useState(0);
  const [isLimitReached, setIsLimitReached] = useState(false);

  // Admin panel state
  const [premiumGrantUsername, setPremiumGrantUsername] = useState("");
  const [premiumRevokeUsername, setPremiumRevokeUsername] = useState("");

  // Temporary state for settings dialog inputs
  const [settings_newProfileIcon, setSettings_newProfileIcon] = useState<string | null>(null);
  const [settings_newEmoji, setSettings_newEmoji] = useState<string | null>(null);


  // Load user profile from localStorage on initial render
  useEffect(() => {
    try {
      const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
      const userProfile = profiles[user];
      if (user.toLowerCase() === 'nirpesh') {
        setIsPremium(true); // Creator is always premium.
      }

      if (userProfile) {
        setProfileIcon(userProfile.profileIcon || null);
        if (user.toLowerCase() !== 'nirpesh') {
          setIsPremium(userProfile.isPremium || false);
        }
        if (user.toLowerCase() === 'nirpesh') {
          setEmoji(userProfile.emoji || '👑');
        }
      } else if (user.toLowerCase() === 'nirpesh') {
        setEmoji('👑');
      }
    } catch (error) {
      console.error("Failed to parse user profiles from localStorage", error);
    }
  }, [user]);

  // Check and update daily message limit
  useEffect(() => {
    if (user === 'Guest' || isPremium || user.toLowerCase() === 'nirpesh') {
        setIsLimitReached(false);
        return;
    }

    try {
        const counts = JSON.parse(localStorage.getItem("roboUserMessageCounts") || "{}");
        const userCount = counts[user];
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        if (userCount && userCount.date === today) {
            setDailyCount(userCount.count);
            if (userCount.count >= DAILY_MESSAGE_LIMIT) {
                setIsLimitReached(true);
            }
        } else {
            // Reset for a new day
            counts[user] = { count: 0, date: today };
            localStorage.setItem("roboUserMessageCounts", JSON.stringify(counts));
            setDailyCount(0);
            setIsLimitReached(false);
        }
    } catch (error) {
        console.error("Failed to process message counts", error);
    }
}, [user, isPremium]);

  // Initialize dialog state when it opens
  useEffect(() => {
    if (isSettingsOpen) {
      setSettings_newProfileIcon(profileIcon);
      if (user.toLowerCase() === 'nirpesh') {
        setSettings_newEmoji(emoji);
      }
      setOldPassword("");
      setNewPassword("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSettingsOpen]);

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
      if (file.size > 4 * 1024 * 1024) { // 4MB limit for Gemini
        toast({
          variant: "destructive",
          title: "File too large",
          description: "Please select an image smaller than 4MB.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const dataUri = loadEvent.target?.result as string;
        setAttachment({ name: file.name, data: dataUri });
      };
      reader.onerror = (error) => {
        console.error("Error reading file:", error);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Could not read the selected file.",
        });
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleSend = async () => {
    if (isLimitReached) {
        toast({
            variant: "destructive",
            title: "Daily Limit Reached",
            description: `You have reached your daily limit of ${DAILY_MESSAGE_LIMIT} messages. Please upgrade to Premium for unlimited access.`,
        });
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
            if (newCount >= DAILY_MESSAGE_LIMIT) {
                setIsLimitReached(true);
                toast({
                    variant: "destructive",
                    title: "Daily Limit Reached",
                    description: `You have used your last message for today. Upgrade to Premium to continue.`,
                });
            }
        } catch (error) {
            console.error("Failed to update message count", error);
        }
    }
  };

  const handleProfileIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 4 * 1024 * 1024) { // 4MB limit
        toast({
          variant: "destructive",
          title: "Image too large",
          description: "Please select an image smaller than 4MB.",
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = (loadEvent) => setSettings_newProfileIcon(loadEvent.target?.result as string);
      reader.onerror = () => toast({ variant: "destructive", title: "Error reading file" });
      reader.readAsDataURL(file);
    }
  };

  const handleSaveSettings = () => {
    if (user === 'Guest') {
        toast({ variant: "destructive", title: "Action not allowed", description: "Guests cannot save profile settings." });
        return;
    }
    try {
      const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
      const userProfile = profiles[user] || {};

      userProfile.profileIcon = settings_newProfileIcon;
      if (user.toLowerCase() === 'nirpesh') {
        userProfile.emoji = settings_newEmoji;
      }
      
      profiles[user] = userProfile;
      localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));

      setProfileIcon(settings_newProfileIcon);
      if (user.toLowerCase() === 'nirpesh') {
        setEmoji(settings_newEmoji);
      }

      toast({
        title: "Settings Saved",
        description: "Your profile has been updated.",
      });
      setIsSettingsOpen(false);
    } catch (error) {
      console.error("Failed to save settings to localStorage", error);
      toast({ variant: "destructive", title: "Error saving settings" });
    }
  };

  const handleChangePassword = () => {
    if (user === 'Guest') {
        toast({ variant: "destructive", title: "Action not allowed", description: "Guests cannot change password." });
        return;
    }
    if (!oldPassword || !newPassword) {
      toast({
        variant: "destructive",
        title: "Password Error",
        description: "Please fill in both password fields.",
      });
      return;
    }
    if (newPassword.length < 6) {
      toast({
        variant: "destructive",
        title: "Password Error",
        description: "New password must be at least 6 characters long.",
      });
      return;
    }

    try {
      let users = JSON.parse(localStorage.getItem("roboUsers") || "{}");
      const storedPassword = users[user];

      let correctOldPassword;
      if (user.toLowerCase() === 'nirpesh') {
        correctOldPassword = storedPassword || 'admin123';
      } else {
        correctOldPassword = storedPassword;
      }

      if (!correctOldPassword) {
        toast({ variant: "destructive", title: "Error", description: "Could not find your account." });
        return;
      }

      if (oldPassword === correctOldPassword) {
        users[user] = newPassword;
        localStorage.setItem("roboUsers", JSON.stringify(users));
        
        toast({
          title: "Success",
          description: "Your password has been changed successfully.",
        });
        setOldPassword("");
        setNewPassword("");
        setIsSettingsOpen(false);
      } else {
        toast({
          variant: "destructive",
          title: "Authentication Error",
          description: "The old password you entered is incorrect.",
        });
      }
    } catch (error) {
      console.error("Failed to change password", error);
      toast({ variant: "destructive", title: "Error", description: "An unexpected error occurred." });
    }
  };

  const handleGoPremium = () => {
    if (user === 'Guest') {
        toast({ variant: "destructive", title: "Action not allowed", description: "Please sign up to go premium." });
        return;
    }
    
    toast({
        title: "Premium Activation",
        description: "For payment and to activate your premium account, please contact parulnirpesh@gmail.com.",
        duration: 9000,
    });
    setIsSettingsOpen(false);
  };

  const handleGrantPremium = () => {
    if (!premiumGrantUsername.trim()) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Please enter a username.",
        });
        return;
    }
    try {
        const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
        const users = JSON.parse(localStorage.getItem("roboUsers") || "{}");
        const targetUser = premiumGrantUsername.trim();

        if (!users[targetUser]) {
             toast({
                variant: "destructive",
                title: "User Not Found",
                description: `The user "${targetUser}" does not exist.`,
            });
            return;
        }

        const userProfile = profiles[targetUser] || {};
        userProfile.isPremium = true;
        profiles[targetUser] = userProfile;
        localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));

        toast({
            title: "Success!",
            description: `${targetUser} has been granted Premium access.`,
        });
        setPremiumGrantUsername("");

    } catch (error) {
        console.error("Failed to grant premium", error);
        toast({ variant: "destructive", title: "Error", description: "Could not grant premium status." });
    }
  };

  const handleRevokePremium = () => {
    if (!premiumRevokeUsername.trim()) {
        toast({
            variant: "destructive",
            title: "Error",
            description: "Please enter a username.",
        });
        return;
    }
    try {
        const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
        const users = JSON.parse(localStorage.getItem("roboUsers") || "{}");
        const targetUser = premiumRevokeUsername.trim();

        if (!users[targetUser]) {
             toast({
                variant: "destructive",
                title: "User Not Found",
                description: `The user "${targetUser}" does not exist.`,
            });
            return;
        }

        const userProfile = profiles[targetUser];

        if (userProfile && userProfile.isPremium) {
            userProfile.isPremium = false;
            profiles[targetUser] = userProfile;
            localStorage.setItem("roboUserProfiles", JSON.stringify(profiles));
            toast({
                title: "Success!",
                description: `Premium access has been revoked from ${targetUser}.`,
            });
        } else {
             toast({
                title: "Info",
                description: `${targetUser} is not a premium user.`,
            });
        }
        setPremiumRevokeUsername("");

    } catch (error) {
        console.error("Failed to revoke premium", error);
        toast({ variant: "destructive", title: "Error", description: "Could not revoke premium status." });
    }
  };

  const handleExpertModeToggle = () => {
    if (user === 'Guest') {
        toast({
            variant: "destructive",
            title: "Action not allowed",
            description: "Please sign up to use this feature.",
        });
        return;
    }

    if (isPremium) {
        const newMode = !isExpertMode;
        setIsExpertMode(newMode);
        toast({
            title: `Expert Coding Mode ${newMode ? 'Activated' : 'Deactivated'}`,
            description: newMode ? 'Robo Master will now act as an expert programmer.' : 'Robo Master will now act as a general assistant.',
        });
    } else {
        toast({
            variant: "destructive",
            title: "Premium Feature Locked",
            description: "Upgrade to Premium to unlock Expert Coding mode and get help from a programming specialist.",
        });
    }
  };

  return (
    <Card className="w-full max-w-3xl flex flex-col h-screen sm:h-[85vh] sm:rounded-lg border-0 sm:border shadow-2xl shadow-primary/10">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border">
            <AvatarImage src={profileIcon || undefined} alt={user} />
            <AvatarFallback>{user.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="text-left">
            <div>
                <span className="text-xl font-bold">{user.toLowerCase() === 'nirpesh' && emoji ? emoji : ''}{user}</span>
                {user.toLowerCase() === "nirpesh" ? <BlueTick /> : (isPremium && <GreenTick />)}
                {user.toLowerCase() === "nirpesh" && <p className="text-sm text-primary font-semibold tracking-wide">System Creator</p>}
                 {user !== 'Guest' && user.toLowerCase() !== "nirpesh" && (
                    <p className="text-sm text-muted-foreground">{isPremium ? 'Premium User' : 'Standard User'}</p>
                 )}
                 {user === 'Guest' && <p className="text-sm text-muted-foreground">Guest User</p>}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
            <ThemeToggle />
            <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Cog className="h-5 w-5" />
                  <span className="sr-only">Settings</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Settings</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                  <h4 className="text-base font-semibold mb-4">Profile</h4>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="profile-icon-upload">Profile Icon</Label>
                      <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16 border">
                          <AvatarImage src={settings_newProfileIcon || undefined} alt={user} />
                          <AvatarFallback>{user.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <Input id="profile-icon-upload" type="file" accept="image/*" onChange={handleProfileIconChange} className="text-sm file:mr-2 file:text-xs" disabled={user==='Guest'} />
                      </div>
                    </div>
                    {user.toLowerCase() === 'nirpesh' && (
                      <div className="space-y-2">
                        <Label htmlFor="user-emoji">Name Emoji</Label>
                        <Input 
                          id="user-emoji" 
                          value={settings_newEmoji || ''} 
                          onChange={(e) => setSettings_newEmoji(e.target.value)}
                          maxLength={2}
                          placeholder="👑"
                          className="w-24"
                        />
                      </div>
                    )}
                  </div>

                  <Separator className="my-6" />
                  <h4 className="text-base font-semibold mb-4">Account Security</h4>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="old-password">Old Password</Label>
                      <Input
                        id="old-password"
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Current password"
                        disabled={user==='Guest'}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="new-password">New Password</Label>
                      <Input
                        id="new-password"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="New password"
                        disabled={user==='Guest'}
                      />
                    </div>
                    <Button variant="secondary" onClick={handleChangePassword} disabled={user==='Guest'}>Change Password</Button>
                  </div>

                  <Separator className="my-6" />
                  <h4 className="text-base font-semibold mb-2">Account Status</h4>
                  <div className="space-y-4">
                    {isPremium ? (
                      user.toLowerCase() === 'nirpesh' ? (
                        <div className="flex items-center gap-2 text-primary font-semibold p-3 bg-primary/10 rounded-lg">
                          <BadgeCheck className="h-5 w-5" />
                          <p>System Creator Account</p>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-green-500 font-semibold p-3 bg-green-500/10 rounded-lg">
                          <Star className="h-5 w-5" />
                          <p>You are a Premium User</p>
                        </div>
                      )
                    ) : (
                      <div>
                        <Button onClick={handleGoPremium} className="w-full bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold" disabled={user==='Guest'}>
                          <Star className="mr-2 h-4 w-4" /> Go Premium for ₹98
                        </Button>
                        <DialogDescription className="text-xs mt-2 text-center">
                          For real payment inquiries, contact parulnirpesh@gmail.com
                        </DialogDescription>
                      </div>
                    )}
                  </div>

                  {user.toLowerCase() === 'nirpesh' && (
                    <>
                      <Separator className="my-6" />
                      <h4 className="text-base font-semibold mb-4">Admin Panel</h4>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="grant-premium-user" className="text-muted-foreground">Grant premium access to a user.</Label>
                          <div className="flex items-center space-x-2">
                            <Input
                              id="grant-premium-user"
                              placeholder="Enter username"
                              value={premiumGrantUsername}
                              onChange={(e) => setPremiumGrantUsername(e.target.value)}
                            />
                            <Button onClick={handleGrantPremium}>Grant Premium</Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="revoke-premium-user" className="text-muted-foreground">Revoke premium access from a user.</Label>
                          <div className="flex items-center space-x-2">
                            <Input
                              id="revoke-premium-user"
                              placeholder="Enter username"
                              value={premiumRevokeUsername}
                              onChange={(e) => setPremiumRevokeUsername(e.target.value)}
                            />
                            <Button onClick={handleRevokePremium} variant="destructive">Revoke Premium</Button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <DialogFooter>
                  <Button onClick={handleSaveSettings} disabled={user==='Guest'}>Save Profile</Button>
                  <Button variant="ghost" onClick={onLogout}>Logout</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onLogout}>
                <LogOut className="h-5 w-5" />
                <span className="sr-only">Logout</span>
            </Button>
        </div>
      </CardHeader>

      <CardContent className="flex-1 p-0 overflow-hidden">
        <ScrollArea className="h-full" viewportRef={scrollViewportRef}>
          <div className="space-y-6 p-4">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex items-end gap-2.5 text-sm ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {msg.role === "ai" && (
                  <div className="flex-shrink-0 grid place-items-center h-8 w-8 rounded-full bg-primary/20 text-primary">
                    <Bot size={18} />
                  </div>
                )}
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 shadow-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary"
                  }`}
                >
                  {msg.attachmentData && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={msg.attachmentData} alt="user attachment" className="rounded-md mb-2 max-h-60 w-auto" />
                  )}
                  {msg.content && (
                    msg.role === 'ai' ? 
                    <MessageRenderer content={msg.content} /> : 
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-end gap-2.5 justify-start">
                 <div className="flex-shrink-0 grid place-items-center h-8 w-8 rounded-full bg-primary/20 text-primary">
                    <Bot size={18} />
                  </div>
                <div className="max-w-[80%] rounded-lg px-4 py-3 bg-secondary shadow-sm">
                  <div className="flex items-center space-x-1.5">
                    <span className="h-2 w-2 bg-primary/70 rounded-full animate-pulse [animation-delay:-0.3s]"></span>
                    <span className="h-2 w-2 bg-primary/70 rounded-full animate-pulse [animation-delay:-0.15s]"></span>
                    <span className="h-2 w-2 bg-primary/70 rounded-full animate-pulse"></span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>

      <CardFooter className="p-4 flex-col items-start gap-2">
        {isLimitReached && (
            <div className="text-center text-sm text-destructive mb-2 p-2 bg-destructive/10 rounded-md w-full">
                You have reached your daily message limit of {DAILY_MESSAGE_LIMIT}. Upgrade to Premium for unlimited messages.
            </div>
        )}
        {attachment && (
            <div className="flex items-center justify-between w-full bg-muted p-2 rounded-md text-sm">
                <span className="truncate text-muted-foreground">Attached: {attachment.name}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={() => setAttachment(null)}>
                    <X size={16} />
                </Button>
            </div>
        )}
         <div className="w-full mb-2">
            <Button
                variant={isExpertMode && isPremium ? 'default' : 'outline'}
                onClick={handleExpertModeToggle}
                disabled={user === 'Guest' || isLoading}
                className="gap-2 group"
            >
                <Star className={`h-4 w-4 transition-colors ${isExpertMode && isPremium ? 'fill-yellow-400 text-yellow-600' : 'text-muted-foreground group-hover:text-foreground'}`} />
                Expert Coding
                {!isPremium && user !== 'Guest' && <Lock className="h-4 w-4 text-muted-foreground" />}
            </Button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex w-full items-center space-x-1 p-1 rounded-full bg-secondary"
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleAttachmentFileChange}
            className="hidden"
            accept="image/*"
          />
          <Button 
            type="button" 
            variant="ghost" 
            size="icon" 
            className="h-10 w-10 flex-shrink-0 rounded-full" 
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || !!attachment || isLimitReached}
          >
            <Paperclip className="h-5 w-5" />
            <span className="sr-only">Attach file</span>
          </Button>
          <Input
            id="userInput"
            placeholder="Message Robo Master..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || isLimitReached}
            autoComplete="off"
            className="h-10 text-base bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <Button type="submit" size="icon" className="h-10 w-10 flex-shrink-0 rounded-full" disabled={isLoading || (!input.trim() && !attachment) || isLimitReached}>
            <Send className="h-5 w-5" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
