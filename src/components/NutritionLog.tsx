import React from 'react';
import { db, auth, collection, setDoc, doc, OperationType, handleFirestoreError, serverTimestamp } from '../firebase';
import { Utensils, Flame, Beef, Wheat, Droplets, Plus, CheckCircle2, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

export const NutritionLog: React.FC = () => {
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [formData, setFormData] = React.useState({
    mealType: 'breakfast',
    calories: 500,
    protein: 30,
    carbs: 50,
    fat: 15,
    date: new Date().toISOString().slice(0, 16),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      const nutritionRef = doc(collection(db, 'nutrition'));
      await setDoc(nutritionRef, {
        ...formData,
        userId: auth.currentUser.uid,
        date: new Date(formData.date),
        createdAt: serverTimestamp(),
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      setFormData({
        mealType: 'breakfast',
        calories: 500,
        protein: 30,
        carbs: 50,
        fat: 15,
        date: new Date().toISOString().slice(0, 16),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'nutrition');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-display font-bold">Fuel Your Body</h2>
        <p className="text-bacchfit-text-muted">Track your macros for optimal recovery</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-bacchfit-card border border-bacchfit-border p-8 rounded-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {/* Meal Type */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Utensils size={14} /> Meal Type
            </label>
            <select
              value={formData.mealType}
              onChange={(e) => setFormData({ ...formData, mealType: e.target.value })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            >
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </div>

          {/* Date & Time */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              Date & Time
            </label>
            <input
              type="datetime-local"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            />
          </div>

          {/* Calories */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Flame size={14} /> Calories (kcal)
            </label>
            <input
              type="number"
              value={formData.calories}
              onChange={(e) => setFormData({ ...formData, calories: parseInt(e.target.value) })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            />
          </div>

          {/* Protein */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Beef size={14} /> Protein (g)
            </label>
            <input
              type="number"
              value={formData.protein}
              onChange={(e) => setFormData({ ...formData, protein: parseInt(e.target.value) })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            />
          </div>

          {/* Carbs */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Wheat size={14} /> Carbs (g)
            </label>
            <input
              type="number"
              value={formData.carbs}
              onChange={(e) => setFormData({ ...formData, carbs: parseInt(e.target.value) })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            />
          </div>

          {/* Fat */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Droplets size={14} /> Fat (g)
            </label>
            <input
              type="number"
              value={formData.fat}
              onChange={(e) => setFormData({ ...formData, fat: parseInt(e.target.value) })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon focus:ring-1 focus:ring-bacchfit-neon outline-none transition-all"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-4">
          <button
            type="submit"
            disabled={loading || !auth.currentUser}
            className={`w-full py-4 rounded-xl font-display font-bold text-lg flex items-center justify-center gap-2 transition-all ${
              !auth.currentUser 
                ? 'bg-bacchfit-border text-bacchfit-text-muted cursor-not-allowed'
                : 'bg-bacchfit-neon text-black hover:brightness-110 active:scale-[0.98]'
            }`}
          >
            {loading ? (
              <Loader2 className="animate-spin" size={24} />
            ) : success ? (
              <>
                <CheckCircle2 size={24} />
                Logged Successfully
              </>
            ) : (
              <>
                <Plus size={24} />
                Log Meal
              </>
            )}
          </button>
          {!auth.currentUser && (
            <p className="text-center text-xs text-red-500 mt-2 font-medium">
              Please sign in to log your nutrition
            </p>
          )}
        </div>
      </form>

      {/* Macro Calculator Info */}
      <div className="mt-8 p-6 bg-bacchfit-card border border-bacchfit-border rounded-2xl">
        <h4 className="text-lg font-display font-bold mb-4">Macro Targets</h4>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center">
            <p className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider mb-1">Protein</p>
            <p className="text-xl font-display font-bold text-bacchfit-neon">180g</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider mb-1">Carbs</p>
            <p className="text-xl font-display font-bold text-white">250g</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider mb-1">Fat</p>
            <p className="text-xl font-display font-bold text-white">80g</p>
          </div>
        </div>
      </div>
    </div>
  );
};
