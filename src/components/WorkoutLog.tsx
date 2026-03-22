import React from 'react';
import { db, auth, collection, setDoc, doc, updateDoc, OperationType, handleFirestoreError, serverTimestamp } from '../firebase';
import { Dumbbell, Clock, Flame, Calendar, Plus, CheckCircle2, Loader2, Trash2, ListPlus, X, Save, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Set {
  reps: number;
  weight: number;
}

interface Exercise {
  name: string;
  sets?: Set[];
  duration?: number; // for cardio
  distance?: number; // for cardio
}

interface WorkoutLogProps {
  initialWorkout?: any;
  onCancelEdit?: () => void;
}

export const WorkoutLog: React.FC<WorkoutLogProps> = ({ initialWorkout, onCancelEdit }) => {
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [formData, setFormData] = React.useState({
    type: initialWorkout?.type || '',
    duration: initialWorkout?.duration || 60,
    date: initialWorkout?.date?.toDate 
      ? initialWorkout.date.toDate().toISOString().slice(0, 16) 
      : (initialWorkout?.date ? new Date(initialWorkout.date).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16)),
    notes: initialWorkout?.notes || '',
  });

  const [exercises, setExercises] = React.useState<Exercise[]>(
    initialWorkout?.exercises || [{ name: '', sets: [{ reps: 10, weight: 60 }] }]
  );

  React.useEffect(() => {
    if (initialWorkout) {
      setFormData({
        type: initialWorkout.type,
        duration: initialWorkout.duration,
        date: initialWorkout.date?.toDate 
          ? initialWorkout.date.toDate().toISOString().slice(0, 16) 
          : new Date(initialWorkout.date).toISOString().slice(0, 16),
        notes: initialWorkout.notes || '',
      });
      setExercises(initialWorkout.exercises);
    }
  }, [initialWorkout]);

  const addExercise = () => {
    setExercises([...exercises, { name: '', sets: [{ reps: 10, weight: 60 }] }]);
  };

  const removeExercise = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const updateExerciseField = (index: number, field: keyof Exercise, value: any) => {
    const newExercises = [...exercises];
    (newExercises[index] as any)[field] = value;
    setExercises(newExercises);
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: keyof Set, value: number) => {
    const newExercises = [...exercises];
    if (newExercises[exerciseIndex].sets) {
      newExercises[exerciseIndex].sets![setIndex][field] = value;
      setExercises(newExercises);
    }
  };

  const handleTypeChange = (type: string) => {
    setFormData({ ...formData, type });
    if (type === 'Cardio') {
      setExercises([{ name: '', duration: 30, distance: 5 }]);
    } else if (type === 'Strength') {
      setExercises([{ name: '', sets: [{ reps: 10, weight: 60 }] }]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    // Validation
    if (!formData.type.trim()) {
      return;
    }

    setLoading(true);
    try {
      const data = {
        type: formData.type.trim(),
        duration: Number(formData.duration) || 0,
        notes: formData.notes.trim(),
        exercises: exercises.filter(ex => ex.name.trim() !== ''),
        userId: auth.currentUser.uid,
        date: new Date(formData.date),
        updatedAt: serverTimestamp(),
      };

      if (initialWorkout?.id) {
        await updateDoc(doc(db, 'workouts', initialWorkout.id), data);
      } else {
        const workoutRef = doc(collection(db, 'workouts'));
        await setDoc(workoutRef, {
          ...data,
          createdAt: serverTimestamp(),
        });
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        if (onCancelEdit) onCancelEdit();
      }, 2000);

      if (!initialWorkout) {
        setFormData({
          type: '',
          duration: 60,
          date: new Date().toISOString().slice(0, 16),
          notes: '',
        });
        setExercises([{ name: '', sets: [{ reps: 10, weight: 60 }] }]);
      }
    } catch (error) {
      handleFirestoreError(error, initialWorkout ? OperationType.UPDATE : OperationType.CREATE, 'workouts');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-display font-bold">
            {initialWorkout ? 'Edit Session' : 'Log Session'}
          </h2>
          <p className="text-bacchfit-text-muted">
            {initialWorkout ? 'Refine your performance data' : 'Record your elite performance metrics'}
          </p>
        </div>
        {initialWorkout && (
          <button
            onClick={onCancelEdit}
            className="p-2 text-bacchfit-text-muted hover:text-white bg-white/5 rounded-lg transition-all"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* General Info */}
        <div className="bg-bacchfit-card border border-bacchfit-border p-8 rounded-2xl space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
                <Dumbbell size={14} /> Workout Name
              </label>
              <input
                type="text"
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                placeholder="e.g. Back Day, Leg Day"
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
                <Calendar size={14} /> Date & Time
              </label>
              <input
                type="datetime-local"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
              />
            </div>
          </div>
        </div>

        {/* Exercises Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-display font-bold flex items-center gap-2">
              <ListPlus size={20} className="text-bacchfit-neon" /> Exercises
            </h3>
            <button
              type="button"
              onClick={addExercise}
              className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold bg-bacchfit-neon/10 text-bacchfit-neon border border-bacchfit-neon/20 rounded-lg hover:bg-bacchfit-neon/20 transition-all"
            >
              <Plus size={14} /> Add Exercise
            </button>
          </div>

          <div className="space-y-4">
            {exercises.map((exercise, exIndex) => (
              <motion.div
                key={exIndex}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-bacchfit-card border border-bacchfit-border rounded-2xl overflow-hidden"
              >
                <div className="p-4 bg-white/5 border-b border-bacchfit-border flex items-center gap-4">
                  <input
                    type="text"
                    value={exercise.name}
                    onChange={(e) => updateExerciseField(exIndex, 'name', e.target.value)}
                    placeholder={formData.type === 'Cardio' ? "Activity (e.g. Running)" : "Exercise Name (e.g. Bench Press)"}
                    className="flex-1 bg-transparent border-none outline-none font-bold placeholder:text-bacchfit-text-muted"
                  />
                  <button
                    type="button"
                    onClick={() => removeExercise(exIndex)}
                    className="text-bacchfit-text-muted hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-12 gap-4 px-2">
                    <div className="col-span-2 text-[10px] font-bold text-bacchfit-text-muted uppercase tracking-wider">Set</div>
                    <div className="col-span-4 text-[10px] font-bold text-bacchfit-text-muted uppercase tracking-wider">Reps</div>
                    <div className="col-span-4 text-[10px] font-bold text-bacchfit-text-muted uppercase tracking-wider">Weight (kg)</div>
                    <div className="col-span-2"></div>
                  </div>

                  {exercise.sets?.map((set, setIndex) => (
                    <div key={setIndex} className="grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-2 text-center font-display font-bold text-bacchfit-text-muted">{setIndex + 1}</div>
                      <div className="col-span-4">
                        <input
                          type="number"
                          value={set.reps}
                          onChange={(e) => updateSet(exIndex, setIndex, 'reps', parseInt(e.target.value))}
                          className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-lg px-3 py-2 text-sm text-center focus:border-bacchfit-neon outline-none"
                        />
                      </div>
                      <div className="col-span-4">
                        <input
                          type="number"
                          value={set.weight}
                          onChange={(e) => updateSet(exIndex, setIndex, 'weight', parseInt(e.target.value))}
                          className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-lg px-3 py-2 text-sm text-center focus:border-bacchfit-neon outline-none"
                        />
                      </div>
                      <div className="col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            const newExercises = [...exercises];
                            newExercises[exIndex].sets = newExercises[exIndex].sets?.filter((_, i) => i !== setIndex);
                            setExercises(newExercises);
                          }}
                          className="text-bacchfit-text-muted hover:text-red-500"
                          disabled={exercise.sets?.length === 1}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      const newExercises = [...exercises];
                      const lastSet = newExercises[exIndex].sets![newExercises[exIndex].sets!.length - 1];
                      newExercises[exIndex].sets!.push({ ...lastSet });
                      setExercises(newExercises);
                    }}
                    className="w-full py-2 mt-2 text-xs font-bold text-bacchfit-text-muted border border-dashed border-bacchfit-border rounded-lg hover:border-bacchfit-neon hover:text-bacchfit-neon transition-all"
                  >
                    + Add Set
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Notes & Summary */}
        <div className="bg-bacchfit-card border border-bacchfit-border p-8 rounded-2xl space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <Clock size={14} /> Duration (min)
            </label>
            <input
              type="number"
              min="0"
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value === '' ? 0 : parseInt(e.target.value) })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider flex items-center gap-2">
              <FileText size={14} /> Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full bg-bacchfit-dark border border-bacchfit-border rounded-xl px-4 py-3 text-white focus:border-bacchfit-neon outline-none h-24 resize-none"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex gap-4">
          {initialWorkout && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="flex-1 py-5 rounded-2xl font-display font-bold text-xl border border-bacchfit-border text-bacchfit-text-muted hover:bg-white/5 transition-all"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !auth.currentUser}
            className={`flex-[2] py-5 rounded-2xl font-display font-bold text-xl flex items-center justify-center gap-2 transition-all ${
              !auth.currentUser 
                ? 'bg-bacchfit-border text-bacchfit-text-muted cursor-not-allowed'
                : 'bg-bacchfit-neon text-black hover:brightness-110 active:scale-[0.98]'
            }`}
          >
            {loading ? (
              <Loader2 className="animate-spin" size={28} />
            ) : success ? (
              <>
                <CheckCircle2 size={28} />
                {initialWorkout ? 'Updated Successfully' : 'Logged Successfully'}
              </>
            ) : (
              <>
                {initialWorkout ? <Save size={28} /> : <Plus size={28} />}
                {initialWorkout ? 'Save Changes' : 'Log Workout'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
