import { Bot, FileUp, Mic, Send, Sparkles } from "lucide-react";
import { ChangeEvent, FormEvent, useRef, useState } from "react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Textarea } from "../components/ui/textarea";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import type { AiConversation } from "../types";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  start: () => void;
}

export function AssistantPage() {
  const conversations = useResource<AiConversation[]>("/assistant/history");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const conversation = await api.post<AiConversation>("/assistant/chat", { message: message.trim() });
      setMessage("");
      conversations.setData([conversation, ...(conversations.data ?? [])]);
      await conversations.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to contact the AI assistant");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionLike }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceMessage("Voice input is not supported in this browser. Type your question or upload a text report.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setVoiceMessage("Listening. Speak your health question clearly.");
    recognition.onerror = () => setVoiceMessage("Voice input stopped. Please try again or type your question.");
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      setMessage((current) => [current, transcript].filter(Boolean).join(" ").trim());
      setVoiceMessage("Voice question added.");
    };
    recognition.start();
  };

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    if (file.size > 1024 * 1024) {
      setError("Upload a text report under 1 MB.");
      event.target.value = "";
      return;
    }
    try {
      const text = await file.text();
      setMessage((current) =>
        [
          current,
          `Please analyze this uploaded report (${file.name}):`,
          text.slice(0, 5000),
        ]
          .filter(Boolean)
          .join("\n\n"),
      );
    } catch {
      setError("Unable to read this file. Upload a plain text report or paste the content.");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <div>
      <div className="premium-panel mb-6 p-6 md:p-8">
        <PageHeader
          title="AI Health Assistant"
          description="Human-friendly triage, report explanation, prescription support, and saved health guidance."
        />
        <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="border-white/80 bg-white/82 shadow-sm">
            <CardContent className="p-5">
              <form className="space-y-4" onSubmit={handleSubmit}>
                <Textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Describe symptoms, readings, medicine questions, or paste a report summary"
                  className="min-h-36 rounded-[18px]"
                />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={handleVoiceInput}>
                      <Mic className="h-4 w-4" />
                      Voice
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      <FileUp className="h-4 w-4" />
                      Upload
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept=".txt,.md,.csv,.json,text/plain,text/markdown,text/csv,application/json"
                      onChange={handleUpload}
                    />
                  </div>
                  <Button disabled={submitting} type="submit">
                    <Send className="h-4 w-4" />
                    {submitting ? "Analyzing" : "Ask assistant"}
                  </Button>
                </div>
                {voiceMessage ? <p className="text-sm text-muted-foreground">{voiceMessage}</p> : null}
                {error ? <p className="rounded-2xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p> : null}
                {conversations.error ? (
                  <p className="rounded-2xl bg-amber-50 p-3 text-sm font-medium text-amber-800">
                    History could not load: {conversations.error}
                  </p>
                ) : null}
              </form>
            </CardContent>
          </Card>
          <div className="glass-dark rounded-[20px] p-5 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-teal-300" />
              <p className="font-bold">Suggested questions</p>
            </div>
            <div className="mt-4 grid gap-3">
              {[
                "Explain my latest lab report",
                "I have fever and body pain for two days",
                "What does this prescription mean?",
                "When should I seek emergency care?",
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setMessage(prompt)}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-3 text-left text-sm font-semibold text-slate-200 transition hover:bg-white/[0.1]"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {conversations.loading ? <LoadingState label="Loading conversation history" /> : null}
      <div className="space-y-4">
        {conversations.data?.length ? (
          conversations.data.map((conversation) => (
            <Card key={conversation.id} className="lift-card">
              <CardContent className="p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Bot className="h-5 w-5 text-primary" />
                  <Badge tone={conversation.risk_level === "critical" ? "danger" : "default"}>
                    {conversation.risk_level}
                  </Badge>
                </div>
                <p className="rounded-[18px] bg-muted p-3 text-sm">{conversation.message}</p>
                <p className="mt-3 text-sm leading-6">{conversation.response}</p>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState title="No assistant history" text="Ask a health question to begin." />
        )}
      </div>
    </div>
  );
}
