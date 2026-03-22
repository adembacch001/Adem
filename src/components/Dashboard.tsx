import React from 'react';
import { db, auth, collection, query, where, onSnapshot, doc, deleteDoc, OperationType, handleFirestoreError } from '../firebase';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Cell } from 'recharts';
import { Activity, Flame, Clock, TrendingUp, Calendar, ArrowRight, Loader2, Trash2, Edit2, ChevronDown, CheckCircle2, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  onEditWorkout: (workout: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onEditWorkout }) => {
  const [workouts, setWorkouts] = React.useState<any[]>([]);
  const [nutrition, setNutrition] = React.useState<any[]>([]);
  const [userProfile, setUserProfile] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);
  const [period, setPeriod] = React.useState(7); // days
  const [selectedMetric, setSelectedMetric] = React.useState('activeTime');
  const [isDeleting, setIsDeleting] = React.useState<string | null>(null);
  const [workoutToDelete, setWorkoutToDelete] = React.useState<any>(null);

  React.useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }

    const userDocRef = doc(db, 'users', auth.currentUser.uid);
    const unsubUser = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        setUserProfile(doc.data());
      }
    });

    const workoutsQuery = query(
      collection(db, 'workouts'),
      where('userId', '==', auth.currentUser.uid)
    );

    const nutritionQuery = query(
      collection(db, 'nutrition'),
      where('userId', '==', auth.currentUser.uid)
    );

    const unsubWorkouts = onSnapshot(workoutsQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setWorkouts(data);
      setLoading(false);
    });

    const unsubNutrition = onSnapshot(nutritionQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setNutrition(data);
    });

    return () => {
      unsubUser();
      unsubWorkouts();
      unsubNutrition();
    };
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayWorkouts = workouts.filter(w => {
    const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
    return d >= today;
  });

  const todayNutrition = nutrition.filter(n => {
    const d = n.date?.toDate ? n.date.toDate() : new Date(n.date);
    return d >= today;
  });

  const stats = {
    caloriesBurned: todayWorkouts.reduce((acc, w) => acc + (w.caloriesBurned || 0), 0),
    activeTime: todayWorkouts.reduce((acc, w) => acc + (w.duration || 0), 0),
    protein: todayNutrition.reduce((acc, n) => acc + (n.protein || 0), 0),
    carbs: todayNutrition.reduce((acc, n) => acc + (n.carbs || 0), 0),
    fat: todayNutrition.reduce((acc, n) => acc + (n.fat || 0), 0),
    totalCalories: todayNutrition.reduce((acc, n) => acc + (n.calories || 0), 0),
  };

  const nutritionChartData = [
    { name: 'Protein', value: stats.protein, color: '#D9FF00' },
    { name: 'Carbs', value: stats.carbs, color: '#444444' },
    { name: 'Fat', value: stats.fat, color: '#222222' },
  ];

  const [confirmDelete, setConfirmDelete] = React.useState<string | null>(null);

  const handleDeleteWorkout = async (id: string) => {
    setIsDeleting(id);
    try {
      await deleteDoc(doc(db, 'workouts', id));
      setWorkoutToDelete(null);
    } catch (error) {
      console.error("Delete failed:", error);
      handleFirestoreError(error, OperationType.DELETE, `workouts/${id}`);
    } finally {
      setIsDeleting(null);
    }
  };

  // Prepare chart data for selected period
  const periodDays = Array.from({ length: period }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (period - 1 - i));
    d.setHours(0, 0, 0, 0);
    return d;
  });

  const activityChartData = periodDays.map(date => {
    const dayWorkouts = workouts.filter(w => {
      const d = w.date?.toDate ? w.date.toDate() : new Date(w.date);
      const workoutDate = new Date(d);
      workoutDate.setHours(0, 0, 0, 0);
      return workoutDate.getTime() === date.getTime();
    });

    const dayNutrition = nutrition.filter(n => {
      const d = n.date?.toDate ? n.date.toDate() : new Date(n.date);
      const nutritionDate = new Date(d);
      nutritionDate.setHours(0, 0, 0, 0);
      return nutritionDate.getTime() === date.getTime();
    });

    let value = 0;
    if (selectedMetric === 'activeTime') {
      value = dayWorkouts.reduce((acc, w) => acc + (w.duration || 0), 0);
    } else if (selectedMetric === 'totalCalories') {
      value = dayNutrition.reduce((acc, n) => acc + (n.calories || 0), 0);
    } else if (selectedMetric === 'protein') {
      value = dayNutrition.reduce((acc, n) => acc + (n.protein || 0), 0);
    }

    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short', month: period > 7 ? 'short' : undefined, day: period > 7 ? 'numeric' : undefined }),
      value: value,
    };
  });

  const getMetricLabel = () => {
    switch (selectedMetric) {
      case 'activeTime': return 'Active Time (min)';
      case 'totalCalories': return 'Calories Consumed';
      case 'protein': return 'Protein (g)';
      default: return 'Activity';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-bacchfit-neon" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero / Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { 
            id: 'totalCalories',
            label: 'Daily Calories', 
            value: stats.totalCalories.toLocaleString(), 
            unit: 'kcal', 
            icon: Activity, 
            color: 'text-bacchfit-neon',
            progress: Math.min((stats.totalCalories / (userProfile?.dailyCalorieGoal || 2500)) * 100, 100),
            goal: userProfile?.dailyCalorieGoal || 2500
          },
          { id: 'activeTime', label: 'Active Time', value: stats.activeTime.toString(), unit: 'min', icon: Clock, color: 'text-blue-500' },
          { id: 'protein', label: 'Protein Goal', value: stats.protein.toString(), unit: 'g', icon: TrendingUp, color: 'text-emerald-500' },
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => setSelectedMetric(stat.id)}
            className={`bg-bacchfit-card border p-6 rounded-2xl relative overflow-hidden group cursor-pointer transition-all ${
              selectedMetric === stat.id 
                ? 'border-bacchfit-neon ring-1 ring-bacchfit-neon/20' 
                : 'border-bacchfit-border hover:border-bacchfit-neon/50'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className={`p-2 rounded-lg bg-white/5 ${stat.color}`}>
                <stat.icon size={20} />
              </div>
              <div className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider">
                {stat.goal ? `Goal: ${stat.goal}` : 'Today'}
              </div>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-display font-bold">{stat.value}</span>
              <span className="text-sm font-medium text-bacchfit-text-muted">{stat.unit}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-medium text-bacchfit-text-muted">
              <span>{stat.label}</span>
              {stat.progress !== undefined && (
                <span className="text-bacchfit-neon font-bold">{Math.round(stat.progress)}%</span>
              )}
            </div>
            {stat.progress !== undefined ? (
              <div className="mt-4 h-2 bg-bacchfit-dark rounded-full overflow-hidden">
                <div 
                  className="h-full bg-bacchfit-neon transition-all duration-500 shadow-[0_0_10px_rgba(217,255,0,0.5)]"
                  style={{ width: `${stat.progress}%` }}
                />
              </div>
            ) : (
              <div className="absolute bottom-0 left-0 h-1 bg-bacchfit-neon/20 w-full group-hover:bg-bacchfit-neon/40 transition-all" />
            )}
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Activity Chart */}
        <div className="lg:col-span-2 bg-bacchfit-card border border-bacchfit-border rounded-2xl p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h3 className="text-lg font-display font-bold">Activity Overview</h3>
              <p className="text-sm text-bacchfit-text-muted">{getMetricLabel()}</p>
            </div>
            <div className="flex bg-bacchfit-dark border border-bacchfit-border rounded-lg p-1">
              {[7, 30, 90].map((d) => (
                <button
                  key={d}
                  onClick={() => setPeriod(d)}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                    period === d 
                      ? 'bg-bacchfit-neon text-black' 
                      : 'text-bacchfit-text-muted hover:text-white'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityChartData}>
                <defs>
                  <linearGradient id="colorCalories" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D9FF00" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#D9FF00" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="#888" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                  dy={10}
                />
                <YAxis 
                  stroke="#888" 
                  fontSize={12} 
                  tickLine={false} 
                  axisLine={false}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#141414', border: '1px solid #222', borderRadius: '12px' }}
                  itemStyle={{ color: '#D9FF00' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#D9FF00" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorCalories)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nutrition Summary */}
        <div className="bg-bacchfit-card border border-bacchfit-border rounded-2xl p-6">
          <h3 className="text-lg font-display font-bold mb-2">Nutrition</h3>
          <p className="text-sm text-bacchfit-text-muted mb-8">Daily macro breakdown</p>
          
          <div className="h-[200px] w-full mb-8">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={nutritionChartData} layout="vertical" margin={{ left: -20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" hide />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#141414', border: '1px solid #222', borderRadius: '12px' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}>
                  {nutritionChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4">
            {nutritionChartData.map((macro, i) => (
              <div key={i} className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: macro.color }} />
                  <span className="text-sm font-medium text-bacchfit-text-muted">{macro.name}</span>
                </div>
                <span className="text-sm font-bold">{macro.value}g</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Workouts List */}
      <div className="bg-bacchfit-card border border-bacchfit-border rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-bacchfit-border flex justify-between items-center">
          <h3 className="text-lg font-display font-bold">Recent Sessions</h3>
        </div>
        <div className="divide-y divide-bacchfit-border">
          {[...workouts].sort((a, b) => {
            const da = a.date?.toDate ? a.date.toDate() : new Date(a.date);
            const db = b.date?.toDate ? b.date.toDate() : new Date(b.date);
            return db.getTime() - da.getTime();
          }).slice(0, 10).map((workout, i) => (
            <div key={workout.id} className="p-4 sm:px-6 flex items-center justify-between hover:bg-white/5 transition-colors group">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-bacchfit-dark border border-bacchfit-border rounded-xl flex items-center justify-center group-hover:border-bacchfit-neon transition-colors">
                  <Calendar size={20} className="text-bacchfit-text-muted group-hover:text-bacchfit-neon" />
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base">{workout.type}</h4>
                  <p className="text-xs text-bacchfit-text-muted">
                    {(workout.date?.toDate ? workout.date.toDate() : new Date(workout.date)).toLocaleDateString()}
                  </p>
                  {workout.notes && (
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-bacchfit-text-muted italic max-w-[150px] sm:max-w-[250px]">
                      <FileText size={10} className="shrink-0" />
                      <span className="truncate">{workout.notes}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4 sm:gap-8">
                <div className="text-right">
                  <p className="text-xs font-bold text-bacchfit-text-muted uppercase tracking-wider">Duration</p>
                  <p className="font-display font-bold">{workout.duration}m</p>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEditWorkout(workout)}
                    className="p-2 text-bacchfit-text-muted hover:text-bacchfit-neon hover:bg-bacchfit-neon/10 rounded-lg transition-all"
                    title="Edit Workout"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => setWorkoutToDelete(workout)}
                    className="p-2 text-bacchfit-text-muted hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all"
                    title="Delete Workout"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {workouts.length === 0 && (
            <div className="p-12 text-center text-bacchfit-text-muted">
              No workouts logged yet. Start training!
            </div>
          )}
        </div>
      </div>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {workoutToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-bacchfit-card border border-bacchfit-border p-8 rounded-3xl max-w-md w-full shadow-2xl"
            >
              <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center mb-6 mx-auto">
                <Trash2 size={32} />
              </div>
              <h3 className="text-2xl font-display font-bold text-center mb-2">Delete Session?</h3>
              <p className="text-bacchfit-text-muted text-center mb-8">
                Are you sure you want to delete this <span className="text-white font-bold">{workoutToDelete.type}</span> session? 
                This action will permanently remove it from your history and charts.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setWorkoutToDelete(null)}
                  className="flex-1 py-4 rounded-xl font-bold border border-bacchfit-border text-bacchfit-text-muted hover:bg-white/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteWorkout(workoutToDelete.id)}
                  disabled={isDeleting === workoutToDelete.id}
                  className="flex-1 py-4 rounded-xl font-bold bg-red-500 text-white hover:bg-red-600 transition-all flex items-center justify-center gap-2"
                >
                  {isDeleting === workoutToDelete.id ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    'Delete Now'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
