import React from 'react';
import { db, auth, collection, query, where, onSnapshot, doc } from '../firebase';
import { GoogleGenAI } from "@google/genai";
import { Send, Bot, User, Loader2, Sparkles, MessageSquare, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export const AICoach: React.FC = () => {
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [userProfile, setUserProfile] = React.useState<any>(null);
  const [recentWorkouts, setRecentWorkouts] = React.useState<any[]>([]);
  const [recentNutrition, setRecentNutrition] = React.useState<any[]>([]);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!auth.currentUser) return;

    const unsubProfile = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) setUserProfile(doc.data());
    });

    const workoutsQuery = query(
      collection(db, 'workouts'),
      where('userId', '==', auth.currentUser.uid)
    );
    const unsubWorkouts = onSnapshot(workoutsQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => doc.data());
      setRecentWorkouts(data.slice(0, 5));
    });

    const nutritionQuery = query(
      collection(db, 'nutrition'),
      where('userId', '==', auth.currentUser.uid)
    );
    const unsubNutrition = onSnapshot(nutritionQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => doc.data());
      setRecentNutrition(data.slice(0, 5));
    });

    // Load chat history from localStorage
    const savedChat = localStorage.getItem(`bacchfit_chat_${auth.currentUser.uid}`);
    if (savedChat) {
      setMessages(JSON.parse(savedChat));
    } else {
      setMessages([{
        role: 'model',
        text: "Hello! I'm your BacchFit AI Coach. I've analyzed your profile and recent activity. How can I help you reach your elite performance goals today?",
        timestamp: Date.now()
      }]);
    }

    return () => {
      unsubProfile();
      unsubWorkouts();
      unsubNutrition();
    };
  }, []);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    if (auth.currentUser && messages.length > 0) {
      localStorage.setItem(`bacchfit_chat_${auth.currentUser.uid}`, JSON.stringify(messages));
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = {
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      
      const context = `
        User Profile: ${JSON.stringify(userProfile)}
        Recent Workouts: ${JSON.stringify(recentWorkouts)}
        Recent Nutrition: ${JSON.stringify(recentNutrition)}
        
        You are the BacchFit AI Coach, an elite performance specialist. 
        Your goal is to provide highly personalized, science-based, and motivating advice on fitness, nutrition, and recovery.
        Use the user's data to give specific recommendations. 
        Keep your tone professional, encouraging, and focused on elite performance.
        Format your responses with clear sections and bullet points where appropriate.
      `;

      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: context,
        },
      });

      // Map messages to Gemini format
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await chat.sendMessage({ message: input });
      
      const aiMessage: Message = {
        role: 'model',
        text: response.text || "I'm sorry, I couldn't process that request.",
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("AI Coach Error:", error);
      setMessages(prev => [...prev, {
        role: 'model',
        text: "I encountered an error while processing your request. Please check your connection and try again.",
        timestamp: Date.now()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (auth.currentUser) {
      localStorage.removeItem(`bacchfit_chat_${auth.currentUser.uid}`);
      setMessages([{
        role: 'model',
        text: "Chat history cleared. How can I help you today?",
        timestamp: Date.now()
      }]);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-bacchfit-neon/10 rounded-xl">
            <Bot className="text-bacchfit-neon" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-display font-bold">AI Performance Coach</h2>
            <p className="text-xs text-bacchfit-text-muted uppercase tracking-wider font-bold">Powered by Gemini Elite</p>
          </div>
        </div>
        <button 
          onClick={clearChat}
          className="p-2 text-bacchfit-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
          title="Clear History"
        >
          <Trash2 size={20} />
        </button>
      </div>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-6 mb-6 pr-4 scrollbar-thin scrollbar-thumb-bacchfit-border scrollbar-track-transparent"
      >
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                msg.role === 'user' ? 'bg-bacchfit-neon text-black' : 'bg-bacchfit-card border border-bacchfit-border text-bacchfit-neon'
              }`}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-bacchfit-neon text-black font-medium rounded-tr-none' 
                  : 'bg-bacchfit-card border border-bacchfit-border text-white rounded-tl-none'
              }`}>
                {msg.text.split('\n').map((line, j) => (
                  <p key={j} className={j > 0 ? 'mt-2' : ''}>{line}</p>
                ))}
              </div>
            </div>
          </motion.div>
        ))}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-bacchfit-card border border-bacchfit-border text-bacchfit-neon flex items-center justify-center">
                <Loader2 size={16} className="animate-spin" />
              </div>
              <div className="bg-bacchfit-card border border-bacchfit-border p-4 rounded-2xl rounded-tl-none">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-bacchfit-neon rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-bacchfit-neon rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-bacchfit-neon rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <form onSubmit={handleSend} className="relative">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your AI Coach about training, diet, or recovery..."
          className="w-full bg-bacchfit-card border border-bacchfit-border rounded-2xl pl-6 pr-14 py-4 text-white focus:border-bacchfit-neon outline-none transition-all shadow-xl"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-bacchfit-neon text-black rounded-xl hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          <Send size={20} />
        </button>
      </form>
      
      <div className="mt-4 flex items-center justify-center gap-6 text-[10px] text-bacchfit-text-muted font-bold uppercase tracking-widest">
        <span className="flex items-center gap-1"><Sparkles size={10} className="text-bacchfit-neon" /> Personalized Advice</span>
        <span className="flex items-center gap-1"><MessageSquare size={10} className="text-bacchfit-neon" /> Real-time Support</span>
      </div>
    </div>
  );
};
