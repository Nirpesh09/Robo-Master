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
import { Send, Bot } from "lucide-react";

interface ChatInterfaceProps {
  user: string;
  onLogout: () => void;
}

interface Message {
  role: "user" | "ai";
  content: string;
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
  const scrollViewportRef = useRef<HTMLDivElement>(null);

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

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const newMessages: Message[] = [...messages, { role: "user", content: input }];
    setMessages(newMessages);
    const currentInput = input;
    setInput("");
    setIsLoading(true);

    const aiResponse = await askAI(currentInput, user);

    setMessages([...newMessages, { role: "ai", content: aiResponse }]);
    setIsLoading(false);
  };

  return (
    <Card className="w-full max-w-md flex flex-col h-[90vh] sm:h-[85vh] min-h-[500px] border-border shadow-2xl shadow-primary/10">
      <CardHeader className="text-center border-b border-border pb-4">
        {user.toLowerCase() === "nirpesh" ? (
          <div>
            <span className="text-xl font-bold">Nirpesh</span>
            <BlueTick />
            <p className="text-sm text-primary font-semibold tracking-wide">System Creator</p>
          </div>
        ) : (
          <p className="text-lg">
            <span className="font-light text-muted-foreground">User:</span>{" "}
            <span className="font-bold">{user}</span>
          </p>
        )}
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
                  <p className="whitespace-pre-wrap">{msg.content}</p>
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex w-full items-center space-x-2"
        >
          <Input
            id="userInput"
            placeholder="Message Robo Master..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            autoComplete="off"
            className="h-11 text-base"
          />
          <Button type="submit" size="icon" className="h-11 w-11 flex-shrink-0" disabled={isLoading || !input.trim()}>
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
