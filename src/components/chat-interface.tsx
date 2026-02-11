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
import { Send, Bot, Paperclip, X, Cog } from "lucide-react";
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
  <span className="ml-1.5 inline-flex items-center justify-center h-5 w-5 rounded-full bg-accent align-middle text-center text-sm font-bold leading-5 text-white">
    ✓
  </span>
);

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

  // Temporary state for settings dialog inputs
  const [settings_newProfileIcon, setSettings_newProfileIcon] = useState<string | null>(null);
  const [settings_newEmoji, setSettings_newEmoji] = useState<string | null>(null);


  // Load user profile from localStorage on initial render
  useEffect(() => {
    try {
      const profiles = JSON.parse(localStorage.getItem("roboUserProfiles") || "{}");
      const userProfile = profiles[user];
      if (userProfile) {
        setProfileIcon(userProfile.profileIcon || null);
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

  // Initialize dialog state when it opens
  useEffect(() => {
    if (isSettingsOpen) {
      setSettings_newProfileIcon(profileIcon);
      if (user.toLowerCase() === 'nirpesh') {
        setSettings_newEmoji(emoji);
      }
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
    if ((!input.trim() && !attachment) || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: input, attachmentData: attachment?.data }];
    setMessages(newMessages);

    const currentInput = input;
    const currentAttachmentData = attachment?.data;

    setInput("");
    setAttachment(null);
    setIsLoading(true);

    const aiResponse = await askAI(currentInput, user, currentAttachmentData);

    setMessages([...newMessages, { role: "ai", content: aiResponse }]);
    setIsLoading(false);
  };

  const handleProfileIconChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1 * 1024 * 1024) { // 1MB limit
        toast({
          variant: "destructive",
          title: "Image too large",
          description: "Please select an image smaller than 1MB.",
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


  return (
    <Card className="w-full max-w-md flex flex-col h-[90vh] sm:h-[85vh] min-h-[500px] border-border shadow-2xl shadow-primary/10">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border">
            <AvatarImage src={profileIcon || undefined} alt={user} />
            <AvatarFallback>{user.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="text-left">
            {user.toLowerCase() === "nirpesh" ? (
              <div>
                <span className="text-xl font-bold">{(emoji || '') + user}</span>
                <BlueTick />
                <p className="text-sm text-primary font-semibold tracking-wide">System Creator</p>
              </div>
            ) : (
              <p className="text-lg">
                <span className="font-light text-muted-foreground">User:</span>{" "}
                <span className="font-bold">{user}</span>
              </p>
            )}
          </div>
        </div>
        
        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Cog className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Profile Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              <div className="space-y-2">
                <Label htmlFor="profile-icon-upload">Profile Icon</Label>
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16 border">
                    <AvatarImage src={settings_newProfileIcon || undefined} alt={user} />
                    <AvatarFallback>{user.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <Input id="profile-icon-upload" type="file" accept="image/*" onChange={handleProfileIconChange} className="text-sm file:mr-2 file:text-xs" />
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
            <DialogFooter>
              <Button onClick={handleSaveSettings}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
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
                      ? "bg-primary text-primary-foreground rounded-br-none"
                      : "bg-secondary rounded-bl-none"
                  }`}
                >
                  {msg.attachmentData && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={msg.attachmentData} alt="user attachment" className="rounded-md mb-2 max-h-60 w-auto" />
                  )}
                  {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex items-end gap-2.5 justify-start">
                 <div className="flex-shrink-0 grid place-items-center h-8 w-8 rounded-full bg-primary/20 text-primary">
                    <Bot size={18} />
                  </div>
                <div className="max-w-[80%] rounded-lg px-4 py-3 bg-secondary rounded-bl-none shadow-sm">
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

      <CardFooter className="p-4 border-t border-border flex-col items-start gap-2">
        {attachment && (
            <div className="flex items-center justify-between w-full bg-muted p-2 rounded-md text-sm">
                <span className="truncate text-muted-foreground">Attached: {attachment.name}</span>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground" onClick={() => setAttachment(null)}>
                    <X size={16} />
                </Button>
            </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex w-full items-center space-x-2"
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
            variant="outline" 
            size="icon" 
            className="h-11 w-11 flex-shrink-0" 
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading || !!attachment}
          >
            <Paperclip className="h-5 w-5" />
            <span className="sr-only">Attach file</span>
          </Button>
          <Input
            id="userInput"
            placeholder="Message Robo Master..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            className="h-11 text-base"
          />
          <Button type="submit" size="icon" className="h-11 w-11 flex-shrink-0" disabled={isLoading || (!input.trim() && !attachment)}>
            <Send className="h-5 w-5" />
            <span className="sr-only">Send</span>
          </Button>
        </form>
        <Button variant="link" className="text-muted-foreground text-xs p-0 h-auto self-center" onClick={onLogout}>
            Logout
        </Button>
      </CardFooter>
    </Card>
  );
}
