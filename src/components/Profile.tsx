import React from 'react';
import { auth, db, doc, getDoc, setDoc, OperationType, handleFirestoreError, serverTimestamp } from '../firebase';
import { User, Target, Ruler, Weight, Activity, Save, Loader2, CheckCircle2, Flame, Sparkles, Edit2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";

export const Profile: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [fetching, setFetching] = React.useState(true);
  const [success, setSuccess] = React.useState(false);
  const [calculatingAI, setCalculatingAI] = React.useState(false);
  const [isEditingGoals, setIsEditingGoals] = React.useState(false);
  const [aiExplanation, setAiExplanation] = React.useState<string | null>(null);
  const [profile, setProfile] = React.useState({
    displayName: '',
    age: 25,
    weight: 75,
    height: 180,
    goal: 'maintain',
    activityLevel: 'moderately_active',
    dailyCalorieGoal: 2500,
    dailyProteinGoal: 150,
    dailyCarbsGoal: 300,
    dailyFatGoal: 70,
  });

  const calculateDailyGoals = async () => {
    setCalculatingAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Calculate daily nutrition goals (calories, protein, carbs, fat) for a person with the following metrics:
          Age: ${profile.age}
          Weight: ${profile.weight}kg
          Height: ${profile.height}cm
          Activity Level: ${profile.activityLevel}
          Goal: ${profile.goal}
          
          Provide the results in grams for macros and calories for energy.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              calories: { type: Type.NUMBER },
              protein: { type: Type.NUMBER },
              carbs: { type: Type.NUMBER },
              fat: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ["calories", "protein", "carbs", "fat"]
          }
        }
      });

      const result = JSON.parse(response.text);
      setAiExplanation(result.explanation);
      setProfile(prev => ({
        ...prev,
        dailyCalorieGoal: Math.round(result.calories),
        dailyProteinGoal: Math.round(result.protein),
        dailyCarbsGoal: Math.round(result.carbs),
        dailyFatGoal: Math.round(result.fat),
      }));
    } catch (error) {
      console.error("AI Calculation failed:", error);
    } finally {
      setCalculatingAI(false);
    }
  };

  React.useEffect(() => {
    if (fetching) return;
    
    const { age, weight, height, goal, activityLevel } = profile;
    if (age > 0 && weight > 0 && height > 0) {
      const timer = setTimeout(() => {
        calculateDailyGoals();
      }, 1500); // 1.5s debounce to allow user to finish typing
      return () => clearTimeout(timer);
    }
  }, [profile.age, profile.weight, profile.height, profile.goal, profile.activityLevel]);

  React.useEffect(() => {
    const fetchProfile = async () => {
      if (!auth.currentUser) {
        setFetching(false);
        return;
      }
      try {
        const docRef = doc(db, 'users', auth.currentUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as any);
        } else {
          setProfile(prev => ({
            ...prev,
            displayName: auth.currentUser?.displayName || '',
          }));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${auth.currentUser.uid}`);
      } finally {
        setFetching(false);
      }
    };
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const docRef = doc(db, 'users', auth.currentUser.uid);
      
      // Explicitly define fields to save to avoid extra fields that might violate rules
      const dataToSave: any = {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        photoURL: auth.currentUser.photoURL || null,
        displayName: profile.displayName || '',
        age: Number(profile.age) || 0,
        weight: Number(profile.weight) || 0,
        height: Number(profile.height) || 0,
        goal: profile.goal || 'maintain',
        activityLevel: profile.activityLevel || 'moderately_active',
        dailyCalorieGoal: Number(profile.dailyCalorieGoal) || 2500,
        dailyProteinGoal: Number(profile.dailyProteinGoal) || 150,
        dailyCarbsGoal: Number(profile.dailyCarbsGoal) || 300,
        dailyFatGoal: Number(profile.dailyFatGoal) || 70,
      };

      // Only set createdAt if it doesn't exist (new user)
      if (!(profile as any).createdAt) {
        dataToSave.createdAt = serverTimestamp();
      } else {
        // If it exists, we send it back as is to satisfy the rules
        dataToSave.createdAt = (profile as any).createdAt;
      }

      console.log('Saving profile data:', dataToSave);
      await setDoc(docRef, dataToSave, { merge: true });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}`);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-bacchfit-neon" size={48} />
      </div>
    );
  }

  if (!auth.currentUser) {
    return (
      <div className="text-center py-20 bg-bacchfit-card border border-bacchfit-border rounded-2xl">
        <User size={48} className="mx-auto text-bacchfit-text-muted mb-4" />
        <h2 className="text-xl font-display font-bold mb-2">Authentication Required</h2>
        <p className="text-bacchfit-text-muted">Please sign in to view and edit your elite profile</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-6 mb-12">
        <div className="relative">
          {auth.currentUser.photoURL ? (
            <img src={auth.currentUser.photoURL} alt="Profile" className="w-24 h-24 rounded-2xl border-2 border-bacchfit-neon p-1" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-bacchfit-card border-2 border-bacchfit-border flex items-center justify-center">
              <User size={40} className="text-bacchfit-text-muted" />
            </div>
          )}
          <div className="absolute -bottom-2 -right-2 bg-bacchfit-neon text-black p-1.5 rounded-lg border-4 border-bacchfit-dark">
            <Activity size={16} />
          </div>
        </div>
        <div>
          <h2 className="text-3xl font-display font-bold">
            {auth.currentUser.displayName || 'Elite Athlete'}
          </h2>
          <p className="text-bacchfit-text-muted">
            {auth.currentUser.email}
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Personal Stats */}
        <div className="space-y-6 bg-bacchfit-card border border-bacchfit-border p-8 rounded-2xl">
          <h3 className="text-lg font-display font-bold flex items-center gap-2">
            <User size={20} className="text-bacchfit-neon" /> Personal Metrics
          </h3>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider">Display Name</label>
              <input
                type="text"
                value={profile.displayName}
                onChange={(e) => setProfile({ ...profile, displayName: e.target.value })}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
                  <User size={14} /> Age
                </label>
                <input
                  type="number"
                  value={profile.age}
                  onChange={(e) => setProfile({ ...profile, age: parseInt(e.target.value) || 0 })}
                  className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
                  <Weight size={14} /> Weight (kg)
                </label>
                <input
                  type="number"
                  value={profile.weight}
                  onChange={(e) => setProfile({ ...profile, weight: parseInt(e.target.value) || 0 })}
                  className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
                <Ruler size={14} /> Height (cm)
              </label>
              <input
                type="number"
                value={profile.height}
                onChange={(e) => setProfile({ ...profile, height: parseInt(e.target.value) || 0 })}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>
        </div>

        {/* Goals & Activity */}
        <div className="space-y-6 bg-bacchfit-card border border-bacchfit-border p-8 rounded-2xl">
          <h3 className="text-lg font-display font-bold flex items-center gap-2">
            <Target size={20} className="text-bacchfit-neon" /> Performance Goals
          </h3>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider">Primary Goal</label>
              <select
                value={profile.goal}
                onChange={(e) => setProfile({ ...profile, goal: e.target.value })}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
              >
                <option value="lose_weight">Lose Weight</option>
                <option value="gain_muscle">Gain Muscle</option>
                <option value="maintain">Maintain Fitness</option>
                <option value="improve_endurance">Improve Endurance</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider">Activity Level</label>
              <select
                value={profile.activityLevel}
                onChange={(e) => setProfile({ ...profile, activityLevel: e.target.value })}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
              >
                <option value="sedentary">Sedentary (Office job)</option>
                <option value="lightly_active">Lightly Active (1-2 days/week)</option>
                <option value="moderately_active">Moderately Active (3-5 days/week)</option>
                <option value="very_active">Very Active (6-7 days/week)</option>
                <option value="extra_active">Extra Active (Elite Athlete)</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-2"><Flame size={14} className="text-orange-500" /> Daily Goals</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingGoals(!isEditingGoals)}
                    className={`p-1.5 rounded-md transition-all ${isEditingGoals ? 'bg-bacchfit-neon text-black' : 'bg-white/5 text-bacchfit-text-muted hover:text-white'}`}
                    title="Manual Edit"
                  >
                    <Edit2 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={calculateDailyGoals}
                    disabled={calculatingAI}
                    className="flex items-center gap-1 text-[10px] bg-bacchfit-neon/10 text-bacchfit-neon px-2 py-1 rounded-md hover:bg-bacchfit-neon/20 transition-all disabled:opacity-50"
                  >
                    {calculatingAI ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                    AI Calculate
                  </button>
                </div>
              </label>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[10px] text-bacchfit-text-muted uppercase">Calories</span>
                  <input
                    type="number"
                    readOnly={!isEditingGoals}
                    value={profile.dailyCalorieGoal}
                    onChange={(e) => setProfile({ ...profile, dailyCalorieGoal: parseInt(e.target.value) || 0 })}
                    className={`w-full bg-bacchfit-dark border rounded-xl px-4 py-2 text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-sm transition-all ${isEditingGoals ? 'border-bacchfit-neon' : 'border-bacchfit-border opacity-70 cursor-not-allowed'}`}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-bacchfit-text-muted uppercase">Protein (g)</span>
                  <input
                    type="number"
                    readOnly={!isEditingGoals}
                    value={profile.dailyProteinGoal}
                    onChange={(e) => setProfile({ ...profile, dailyProteinGoal: parseInt(e.target.value) || 0 })}
                    className={`w-full bg-bacchfit-dark border rounded-xl px-4 py-2 text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-sm transition-all ${isEditingGoals ? 'border-bacchfit-neon' : 'border-bacchfit-border opacity-70 cursor-not-allowed'}`}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-bacchfit-text-muted uppercase">Carbs (g)</span>
                  <input
                    type="number"
                    readOnly={!isEditingGoals}
                    value={profile.dailyCarbsGoal}
                    onChange={(e) => setProfile({ ...profile, dailyCarbsGoal: parseInt(e.target.value) || 0 })}
                    className={`w-full bg-bacchfit-dark border rounded-xl px-4 py-2 text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-sm transition-all ${isEditingGoals ? 'border-bacchfit-neon' : 'border-bacchfit-border opacity-70 cursor-not-allowed'}`}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-bacchfit-text-muted uppercase">Fat (g)</span>
                  <input
                    type="number"
                    readOnly={!isEditingGoals}
                    value={profile.dailyFatGoal}
                    onChange={(e) => setProfile({ ...profile, dailyFatGoal: parseInt(e.target.value) || 0 })}
                    className={`w-full bg-bacchfit-dark border rounded-xl px-4 py-2 text-white outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none text-sm transition-all ${isEditingGoals ? 'border-bacchfit-neon' : 'border-bacchfit-border opacity-70 cursor-not-allowed'}`}
                  />
                </div>
              </div>
              
              <AnimatePresence>
                {aiExplanation && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 p-4 bg-bacchfit-neon/5 border border-bacchfit-neon/20 rounded-xl text-[11px] text-bacchfit-text-muted leading-relaxed"
                  >
                    <div className="flex items-center gap-2 text-bacchfit-neon font-bold mb-1 uppercase tracking-wider">
                      <Sparkles size={12} /> AI Recommendation
                    </div>
                    {aiExplanation}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="pt-6">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-bacchfit-neon text-black rounded-xl font-display font-bold text-lg flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={24} />
                ) : success ? (
                  <>
                    <CheckCircle2 size={24} />
                    Profile Updated
                  </>
                ) : (
                  <>
                    <Save size={24} />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
