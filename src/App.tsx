import React, { useState, useEffect, useRef } from "react";
import { 
  Phone, 
  Mail, 
  Linkedin, 
  MapPin, 
  Volume2, 
  VolumeX, 
  MessageSquare, 
  Sparkles, 
  Languages, 
  Award, 
  Briefcase, 
  GraduationCap, 
  Wrench, 
  Heart, 
  Send, 
  Loader2, 
  RefreshCw,
  Copy,
  Check,
  Megaphone,
  UserCheck
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { LORELEI_PROFILE } from "./data.js";
import { playBase64Audio, speakWithWebSpeech } from "./utils.js";

interface Message {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}

export default function App() {
  // Locale State for the resume display
  const [lang, setLang] = useState<"en" | "fr">("en");
  
  // Conversation state
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      role: "model",
      content: "Hello, my name is Lorelei Jugnet. How I can helop you?", // Matching requested starting line strictly
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Voice engine states
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceEngine, setVoiceEngine] = useState<"gemini" | "browser">("gemini");
  const [voiceCharacter, setVoiceCharacter] = useState<"Kore" | "Zephyr" | "Puck">("Kore");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  
  // Active reading elements (e.g., when clicking "Listen to this section")
  const [narratingSection, setNarratingSection] = useState<string | null>(null);

  // References to stop audio/cancel speech
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto scroll to latest chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  // Clean speaking state on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Voice profiles mapping
  const voiceProfiles = {
    Kore: { name: "Kore (Cheerfully Fluent)", frLabel: "Voix féminine 1" },
    Zephyr: { name: "Zephyr (Professional Narrator)", frLabel: "Voix masculine 1" },
    Puck: { name: "Puck (Energetic & Direct)", frLabel: "Voix féminine 2" }
  };

  // Helper: Copy details safely
  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Helper: Stop active speech cleanly
  const stopSpeaking = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setNarratingSection(null);
  };

  // Speaks using the configured pipeline (Gemini TTS vs Browser Web Speech)
  const speakText = async (text: string, forceSectionId?: string) => {
    stopSpeaking();
    if (!voiceEnabled) return;

    if (forceSectionId) {
      setNarratingSection(forceSectionId);
    }

    if (voiceEngine === "gemini") {
      try {
        const response = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, voice: voiceCharacter })
        });
        
        if (!response.ok) {
          // Check for quota or rate limits to flag inside the UI
          if (response.status === 429 || response.status === 500) {
            setQuotaExceeded(true);
          }
          throw new Error("Gemini TTS response failed. Falling back to native browser speech.");
        }
        
        const data = await response.json();
        if (data.audio) {
          const audio = await playBase64Audio(
            data.audio,
            () => setIsSpeaking(true),
            () => {
              setIsSpeaking(false);
              setNarratingSection(null);
            }
          ).catch((playErr) => {
            console.warn("Audio playback failed, possibly codec unsupported. Retrying with Web Speech.", playErr);
            throw playErr;
          });
          
          if (audio) {
            activeAudioRef.current = audio;
          }
        } else {
          throw new Error("No audio key in API response.");
        }
      } catch (err) {
        console.warn("Gemini Cloud TTS failed, executing backup synthesis:", err);
        // Fallback dynamically
        const speechLang = lang === "fr" ? "fr-FR" : "en-US";
        const utter = speakWithWebSpeech(
          text,
          speechLang,
          () => setIsSpeaking(true),
          () => {
            setIsSpeaking(false);
            setNarratingSection(null);
          }
        );
        if (utter) {
          activeUtteranceRef.current = utter;
        }
      }
    } else {
      // Direct client synthesis
      const speechLang = lang === "fr" ? "fr-FR" : "en-US";
      const utter = speakWithWebSpeech(
        text,
        speechLang,
        () => setIsSpeaking(true),
        () => {
          setIsSpeaking(false);
          setNarratingSection(null);
        }
      );
      if (utter) {
        activeUtteranceRef.current = utter;
      }
    }
  };

  // Initial sound splash when launching or tapping greeting
  const playStarterGreeting = () => {
    speakText("Hello, my name is Lorelei Jugnet, how can I help you?");
  };

  // Submit recruiter message to Lorelei's Virtual Assistant
  const handleSendMessage = async (customMessage?: string) => {
    const textToSend = customMessage?.trim() || inputText.trim();
    if (!textToSend) return;

    stopSpeaking();
    if (!customMessage) {
      setInputText("");
    }

    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: textToSend,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setIsGenerating(true);

    try {
      // Build previous messages list to maintain stateful context
      const chatPayload = messages.concat(newUserMessage).map((m) => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: chatPayload })
      });

      if (!res.ok) {
        throw new Error("Chat request failed");
      }

      const data = await res.json();
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "model",
        content: data.replyText,
        timestamp: new Date()
      };

      setMessages((prev) => [...prev, assistantMessage]);
      setIsGenerating(false);

      // Speak answer automatically
      if (voiceEnabled) {
        speakText(data.replyText);
      }
    } catch (err: any) {
      console.error(err);
      setIsGenerating(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "model",
          content: "I apologize, my digital connection is briefly interrupted. Please ensure process.env.GEMINI_API_KEY is properly initialized under Settings > Secrets. You can also review her full professional summary on the left-hand panel!",
          timestamp: new Date()
        }
      ]);
    }
  };

  // Clean resets Chat history back to pristine start
  const handleResetChat = () => {
    stopSpeaking();
    setMessages([
      {
        id: "init",
        role: "model",
        content: "Hello, my name is Lorelei Jugnet. How I can helop you?",
        timestamp: new Date()
      }
    ]);
  };

  // Premade audio narrations for sections to show off the "Bilingual Voice Narrator" capability
  const narrateExperience = (company: string, role: string, bullets: string[]) => {
    const speechStr = `Regarding my experience at ${company} as a ${role}: I focused on configuring and monitoring social media advertising campaigns, optimizing live metrics like CPC and CTR to increase return on investment, crafting analytics dashboards in Looker Studio, and managing creators. Here are key highlights: ${bullets.join(". ")}`;
    speakText(speechStr, company);
  };

  const narrateEducation = (school: string, degree: string, details: string[]) => {
    const speechStr = `Concerning my education at ${school}: I obtained a ${degree}, where I worked on in-depth analysis of consumer behaviors, multi-channel acquisition strategy, marketing databases and decision-making metrics.`;
    speakText(speechStr, school);
  };

  const narrateIntroPitchFr = () => {
    const pitch = "Bonjour, je m'appelle Lorelei Jugnet, je suis actuellement en recherche active d'un CDI en tant que Paid Marketing Manager. J'ai deux ans d'expérience alternée au Figaro Étudiant et Techni-cam, et je maîtrise Google Ads, Meta Business et TikTok Ads. Écoutons ensemble mon parcours en anglais !";
    speakText(pitch, "pitch-fr");
  };

  const narrateIntroPitchEn = () => {
    const pitch = "Hello, my name is Loreley Jugnet. Welcome to my professional audio resume workspace! I'm looking for a CDI as a Paid Marketing Manager in the Paris area. Let's speak about digital acquisition and campaign performance optimization!";
    speakText(pitch, "pitch-en");
  };

  // Sample prompt questions for fast UX
  const samplePrompts = [
    {
      title: "Tell me about your Figaro Experience",
      fr: "Raconte-moi ton expérience au Figaro Étudiant",
      prompt: "Can you explain your professional experience at Le Figaro Étudiant in English?"
    },
    {
      title: "What are your core Ads tools?",
      fr: "Quels sont tes outils publicitaires ?",
      prompt: "What advertising networks, analytic tools, and creation software do you master?"
    },
    {
      title: "Why hire you in paid acquisition?",
      fr: "Pourquoi devrions-nous t'embaucher ?",
      prompt: "What makes you great as a Paid Marketing Manager? Pitch me your top hard & soft skills."
    },
    {
      title: "What are your personal interests?",
      fr: "Quelles sont tes passions ?",
      prompt: "What do you do outside of marketing? I heard you play piano and love MotoGP."
    }
  ];

  return (
    <div id="lorelei-voice-portfolio" className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans ambient-bg">
      {/* HEADER BAR */}
      <header id="app-header" className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-100 px-6 py-4 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-13 h-13 rounded-full bg-indigo-600 text-white flex items-center justify-center font-display font-bold text-lg shadow-sm border-2 border-white">
                LJ
              </div>
              {/* Pulsing indicator representing English active state */}
              <span className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white ${isSpeaking ? 'bg-emerald-500 animate-ping' : 'bg-indigo-500'}`} />
              <span className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white ${isSpeaking ? 'bg-emerald-500' : 'bg-indigo-500'}`} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-display font-medium tracking-tight text-slate-900 flex items-center gap-2">
                {LORELEI_PROFILE.name}
                <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-medium font-mono">
                  Bilingual AI Twin
                </span>
              </h1>
              <p className="text-xs md:text-sm text-slate-500">
                {lang === "en" ? LORELEI_PROFILE.title.en : LORELEI_PROFILE.title.fr} • Paris, FR
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-3">
            {/* Action Toggles for languages */}
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 border border-slate-200" id="lang-toggle-container">
              <button
                id="btn-lang-en"
                onClick={() => setLang("en")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                  lang === "en"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span>🇬🇧</span> English
              </button>
              <button
                id="btn-lang-fr"
                onClick={() => setLang("fr")}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
                  lang === "fr"
                    ? "bg-white text-indigo-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <span>🇫🇷</span> Français
              </button>
            </div>

            {/* Speaking Status Waveform */}
            <div className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100/80 transition px-3 py-1.5 rounded-lg border border-slate-200">
              <span className="text-xs font-mono text-slate-500">
                {isSpeaking ? "Speaking English" : "Ready to speak"}
              </span>
              <div className="flex items-end gap-0.5 h-4 w-6">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`wave-bar w-0.8 bg-indigo-600 rounded-full ${
                      isSpeaking ? "h-full" : "h-[25%]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* CORE CONTENT LAYOUT */}
      <main className="max-w-7xl mx-auto w-full px-4 md:px-6 py-6 md:py-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: INTERACTIVE RESUME & SKILLS PANEL (7 Cols on large screen) */}
        <section id="resume-panel" className="lg:col-span-7 flex flex-col gap-6">
          
          {/* INTRO SPEECH CARD */}
          <div id="intro-card" className="bg-gradient-to-br from-indigo-900 to-indigo-950 text-white rounded-2xl p-6 md:p-8 shadow-md relative overflow-hidden">
            <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute left-0 bottom-0 -translate-x-12 translate-y-12 w-48 h-48 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row gap-6 md:items-center">
              <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md shrink-0 flex flex-col items-center justify-center text-center">
                <Sparkles className="w-8 h-8 text-emerald-400 animate-pulse mb-2" />
                <span className="text-xs font-mono tracking-widest text-indigo-200 uppercase font-bold">Listen Pitch</span>
              </div>
              
              <div className="flex-1">
                <h2 className="text-lg md:text-xl font-display font-600 mb-2">
                  {lang === "en" ? "Looking for Paid Marketing Manager Position (CDI)" : "Je recherche un CDI en Paid Marketing"}
                </h2>
                <p className="text-sm text-indigo-100 leading-relaxed font-light mb-4">
                  {lang === "en" ? LORELEI_PROFILE.summary.en : LORELEI_PROFILE.summary.fr}
                </p>

                {/* Inline pitch audio narrators */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    id="btn-narrate-pitch-en"
                    onClick={() => narrateIntroPitchEn()}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                      narratingSection === "pitch-en"
                        ? "bg-emerald-500 text-white animate-pulse"
                        : "bg-indigo-800 hover:bg-slate-800 text-indigo-100"
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>🗣️ Pitch in English (B1/B2)</span>
                  </button>
                  <button
                    id="btn-narrate-pitch-fr"
                    onClick={() => narrateIntroPitchFr()}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium transition-all ${
                      narratingSection === "pitch-fr"
                        ? "bg-emerald-500 text-white"
                        : "bg-indigo-800/60 hover:bg-indigo-800 text-indigo-100"
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5 text-indigo-300" />
                    <span>🗣️ Pitch en Français</span>
                  </button>
                  {isSpeaking && (
                    <button
                      id="btn-stop-audio"
                      onClick={() => stopSpeaking()}
                      className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-medium flex items-center gap-1.5"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>{lang === "en" ? "Stop Speech" : "Arrêter la voix"}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* WORK EXPERIENCE */}
          <div id="experience-section" className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display font-medium text-lg text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                {lang === "en" ? "Professional Experiences" : "Expériences professionnelles"}
              </h3>
              <span className="text-xs text-slate-400 italic">
                {lang === "en" ? "*Click 🔊 to hear details read by my voice*" : "*Cliquez sur 🔊 pour l'audio en anglais*"}
              </span>
            </div>

            <div className="flex flex-col gap-6">
              {(lang === "en" ? LORELEI_PROFILE.experiences.en : LORELEI_PROFILE.experiences.fr).map((job, idx) => (
                <div key={idx} className="relative pl-6 border-l-2 border-slate-100 hover:border-indigo-400 transition-colors py-1 group">
                  {/* Circle locator bullet point */}
                  <span className="absolute -left-[6px] top-1.5 h-[10px] w-[10px] rounded-full bg-slate-200 group-hover:bg-indigo-600 transition-colors" />

                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-1 mb-2">
                    <div>
                      <h4 className="font-display font-medium text-slate-800 group-hover:text-indigo-700 transition-colors">
                        {job.role}
                      </h4>
                      <p className="text-xs font-mono text-indigo-600 font-semibold uppercase">
                        {job.company} • <span className="text-slate-400 normal-case font-normal">{job.location}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400 bg-slate-50 border border-slate-100 px-2.5 py-0.5 rounded-full font-mono shrink-0">
                        {job.period}
                      </span>
                      {/* Hear Experience button */}
                      <button
                        title="Read this experience aloud"
                        onClick={() => narrateExperience(job.company, job.role, job.bulletPoints)}
                        className={`p-1.5 rounded-lg border transition ${
                          narratingSection === job.company 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 animate-pulse" 
                            : "bg-slate-50 hover:bg-slate-100 text-indigo-600 border-slate-200"
                        }`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <ul className="list-disc pl-4 text-xs text-slate-600 leading-relaxed flex flex-col gap-1.5">
                    {job.bulletPoints.map((bp, bIdx) => (
                      <li key={bIdx}>{bp}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* EDUCATION & FORMATIONS */}
          <div id="education-section" className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-4">
            <h3 className="font-display font-medium text-lg text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              {lang === "en" ? "Academic Education" : "Formations & Diplômes"}
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(lang === "en" ? LORELEI_PROFILE.educations.en : LORELEI_PROFILE.educations.fr).map((edu, idx) => (
                <div key={idx} className="bg-slate-50/50 p-4 rounded-xl border border-slate-100/80 hover:bg-slate-50 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2.5 mb-1">
                      <div>
                        <h4 className="font-display font-medium text-sm text-slate-800 leading-tight">
                          {edu.degree}
                        </h4>
                        <span className="text-xs text-indigo-600 font-mono font-medium block">
                          {edu.school} • <span className="text-slate-400 font-normal">{edu.location}</span>
                        </span>
                      </div>
                      <button
                        title="Say details"
                        onClick={() => narrateEducation(edu.school, edu.degree, edu.details)}
                        className={`p-1 rounded-lg border shrink-0 transition ${
                          narratingSection === edu.school
                            ? "bg-emerald-50 text-emerald-700 border-emerald-300 animate-pulse"
                            : "bg-white hover:bg-slate-100 border-slate-200 text-slate-500 hover:text-indigo-600"
                        }`}
                      >
                        <Volume2 className="w-3 h-3" />
                      </button>
                    </div>
                    <ul className="list-disc pl-4 text-[11px] text-slate-500 leading-normal flex flex-col gap-1 mt-2.5">
                      {edu.details.map((detail, dIdx) => (
                        <li key={dIdx}>{detail}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-2 text-right">
                    {edu.period}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SKILLS SET & CATEGORIZED TOOLS */}
          <div id="skills-tools" className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* HARD & SOFT SKILLS */}
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-4">
              <h3 className="font-display font-medium text-base text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
                <Wrench className="w-4 h-4 text-indigo-600" />
                {lang === "en" ? "Skills Profile" : "Profil des compétences"}
              </h3>

              <div>
                <span className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider block mb-2">
                  Hard Skills
                </span>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {(lang === "en" ? LORELEI_PROFILE.hardSkills.en : LORELEI_PROFILE.hardSkills.fr).map((s, idx) => (
                    <span key={idx} className="bg-indigo-50 text-indigo-700 text-[11px] px-2.5 py-1 rounded-lg font-medium">
                      {s}
                    </span>
                  ))}
                </div>

                <span className="text-xs font-mono font-bold uppercase text-slate-400 tracking-wider block mb-2">
                  Soft Skills
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(lang === "en" ? LORELEI_PROFILE.softSkills.en : LORELEI_PROFILE.softSkills.fr).map((s, idx) => (
                    <span key={idx} className="bg-slate-100 text-slate-700 text-[11px] px-2.5 py-1 rounded-lg font-medium">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* MARKETING TOOLS EXPERTISE (BENTO STYLE) */}
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-4">
              <h3 className="font-display font-medium text-base text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Tools & Platforms
              </h3>

              <div className="flex flex-col gap-3">
                {LORELEI_PROFILE.tools.map((cat, idx) => (
                  <div key={idx}>
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block mb-1">
                      {cat.category}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {cat.skills.map((tool, sIdx) => (
                        <span key={sIdx} className="bg-slate-50 hover:bg-indigo-50/50 hover:text-indigo-600 transition text-[10px] text-slate-600 border border-slate-200/60 px-2 py-0.5 rounded-md font-mono">
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* MINOR INFO: CERTIFICATIONS & INTERESTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* HER CERTIFICATIONS */}
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-3.5">
              <h3 className="font-display font-medium text-sm text-slate-900 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 pb-2">
                <Award className="w-4 h-4 text-amber-500" />
                {lang === "en" ? "Certifications" : "Certifications obtenu"}
              </h3>
              <div className="flex flex-col gap-2">
                {(lang === "en" ? LORELEI_PROFILE.certifications.en : LORELEI_PROFILE.certifications.fr).map((cert, idx) => (
                  <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-600">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{cert}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* INTERESTS */}
            <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-100 flex flex-col gap-3.5">
              <h3 className="font-display font-medium text-sm text-slate-900 uppercase tracking-wide flex items-center gap-2 border-b border-slate-100 pb-2">
                <Heart className="w-4 h-4 text-rose-500" />
                {lang === "en" ? "Personal Interests" : "Centres d'intérêt"}
              </h3>
              <div className="flex flex-col gap-2">
                {(lang === "en" ? LORELEI_PROFILE.interests.en : LORELEI_PROFILE.interests.fr).map((item, idx) => (
                  <div key={idx} className="text-xs text-slate-600 flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                    <span className="text-indigo-500 font-mono">•</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* QUICK COPY TO DIRECT CONTACT RECRUITMENT */}
          <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 text-white rounded-lg p-2 shrink-0">
                <Megaphone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-indigo-900">
                  {lang === "en" ? "Hire Lorelei Jugnet" : "Contacter Lorelei Jugnet"}
                </p>
                <p className="text-[11px] text-indigo-700">
                  Paris Region • jugnet.lorelei@gmail.com
                </p>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button
                onClick={() => copyToClipboard(LORELEI_PROFILE.contact.email, "email")}
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 hover:text-indigo-700 border border-slate-200 text-xs transition"
              >
                {copiedField === "email" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === "email" ? "Copied" : "Copy Email"}</span>
              </button>
            </div>
          </div>

        </section>

        {/* RIGHT COLUMN: AI DIGITAL TWIN DIALOGUE & SPEECH CONTROL (5 Cols) */}
        <section id="ai-voice-companion" className="lg:col-span-5 flex flex-col gap-6">
          
          {/* AUDIO SYNTHESIS PREFERENCES BLOCK */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col gap-4">
            <h3 className="font-display font-medium text-sm uppercase tracking-wider text-slate-800 flex items-center gap-1.5 border-b border-indigo-100 pb-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Voice Settings
            </h3>

            {/* Master Speak Toggler */}
            <div className="flex items-center justify-between bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-100">
              <div className="flex flex-col">
                <span className="text-xs font-medium text-slate-800">
                  Bilingual Voice Output
                </span>
                <span className="text-[10px] text-slate-400">
                  Read answers automatically using sound synthesis
                </span>
              </div>
              <button
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                className={`p-2 rounded-xl transition ${
                  voiceEnabled 
                    ? "bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs" 
                    : "bg-slate-200 text-slate-400"
                }`}
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            {voiceEnabled && (
              <div className="flex flex-col gap-3">
                {quotaExceeded && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-800 leading-normal flex items-start gap-1.5">
                    <span className="text-amber-500 font-bold shrink-0">⚠️</span>
                    <div>
                      Gemini TTS cloud limit reached. 
                      <strong> Auto-switched to unlimited Local Browser Speech!</strong> You can still enjoy fluent bilingual speaking with zero interruption.
                    </div>
                  </div>
                )}

                {/* Voice Synthesis Engine Selection */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setVoiceEngine("gemini")}
                    className={`p-2 rounded-xl text-xs font-medium border text-center transition ${
                      voiceEngine === "gemini"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-300"
                        : "bg-slate-50/50 text-slate-500 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    🚀 Gemini Cloud (HQ)
                  </button>
                  <button
                    onClick={() => setVoiceEngine("browser")}
                    className={`p-2 rounded-xl text-xs font-medium border text-center transition ${
                      voiceEngine === "browser"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                        : "bg-slate-50/50 text-slate-500 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    ⚡ Local Browser Speech
                  </button>
                </div>

                {/* Voice Character Model when on Gemini cloud */}
                {voiceEngine === "gemini" && (
                  <div>
                    <label className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-1">
                      Choose AI Speaker Profile:
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(["Kore", "Zephyr", "Puck"] as const).map((char) => (
                        <button
                          key={char}
                          onClick={() => setVoiceCharacter(char)}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold text-center uppercase tracking-wider transition border ${
                            voiceCharacter === char
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {char}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] italic text-slate-400 block mt-1">
                      Profile Name: {voiceProfiles[voiceCharacter].name}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* MAIN INTERACTIVE CHAT SCREEN */}
          <div className="bg-white rounded-3xl p-5 shadow-md border border-slate-100 flex-1 flex flex-col gap-4 min-h-[460px]">
            
            {/* AVATAR INTERFACE */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                {/* Simulated interactive avatar graphic */}
                <div className="relative">
                  <div className={`w-12 h-12 rounded-2xl ambient-gradient text-white flex items-center justify-center font-bold text-lg pointer-events-none shadow-sm ${isSpeaking ? 'animate-pulse' : ''}`}>
                    LJ
                  </div>
                  <span className="absolute -bottom-1 -right-1 block h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    Interview Loreleï
                    {isSpeaking && <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium animate-pulse">Speaking</span>}
                  </h4>
                  <p className="text-[10px] text-slate-400">
                    Expert digital twins answers resume details
                  </p>
                </div>
              </div>

              {/* Reset session */}
              <button
                onClick={handleResetChat}
                title="Restart conversation"
                className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* CONVERSATION SCROLL FEED */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto max-h-[360px] md:max-h-[380px] p-2 rounded-2xl bg-slate-50/50 border border-slate-100 flex flex-col gap-3.5"
            >
              <AnimatePresence initial={false}>
                {messages.map((m) => (
                  <motion.div
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex flex-col max-w-[85%] ${
                      m.role === "user" ? "self-end items-end" : "self-start items-start"
                    }`}
                  >
                    <div
                      className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                        m.role === "user"
                          ? "bg-indigo-600 text-white rounded-tr-none shadow-xs"
                          : "bg-white text-slate-700 rounded-tl-none shadow-xs border border-slate-100"
                      }`}
                    >
                      {m.content}
                    </div>
                    {/* Speak feedback speaker trigger next to message bubble */}
                    {m.role === "model" && (
                      <div className="flex gap-2 mt-1 px-1">
                        <button
                          onClick={() => speakText(m.content)}
                          className="flex items-center gap-1 text-[10px] text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          <Volume2 className="w-3 h-3" />
                          Listen Speech
                        </button>
                        <span className="text-[9px] text-slate-400 font-mono">
                          {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {isGenerating && (
                <div className="self-start flex flex-col items-start gap-1 p-2">
                  <div className="flex items-center gap-2 bg-white px-3.5 py-3 rounded-2xl border border-slate-100 shadow-xs">
                    <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
                    <span className="text-xs text-slate-400 font-light">
                      Lorelei is formulating voice answer...
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* QUICK PRESELECTED TOPIC PROMPTS */}
            <div id="topics-row" className="flex flex-col gap-1.5">
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block">
                Sample Interview Prompts:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {samplePrompts.map((p, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(p.prompt)}
                    className="p-2 bg-slate-50 hover:bg-indigo-50/30 hover:border-indigo-200 border border-slate-200/60 rounded-xl text-left text-[11px] text-slate-700 hover:text-indigo-700 transition"
                  >
                    <p className="font-semibold leading-tight mb-0.5 truncate flex items-center gap-1">
                      <span>🇬🇧</span> {p.title}
                    </p>
                    <p className="text-[9px] text-slate-400 truncate">
                      🇫🇷 {p.fr}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* INPUT WORKSPACE */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="mt-2 flex gap-2"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask me something about my experience..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 hover:border-slate-300 focus:outline-hidden focus:border-indigo-600 text-xs transition"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isGenerating}
                className="bg-indigo-600 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-xl px-4 py-2 text-xs font-semibold flex items-center justify-center transition"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {/* USER GREETING TRIGGER FOR LITERALLY STARTING */}
            <div className="flex justify-center mt-1 border-t border-slate-50 pt-3">
              <button
                onClick={playStarterGreeting}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-full text-[11px] font-medium transition"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Hear opening Greeting: "{messages[0].content}"</span>
              </button>
            </div>

          </div>
        </section>
      </main>
    </div>
  );
}
