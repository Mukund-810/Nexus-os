import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { useRoutines } from './hooks/useRoutines';
import { useHabits } from './hooks/useHabits';
import { useGoals } from './hooks/useGoals';
import { usePWAInstall } from './hooks/usePWAInstall';
import { AppShell } from './components/layout/AppShell';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { HabitsPage } from './pages/HabitsPage';
import { GoalsPage } from './pages/GoalsPage';
import { SettingsPage } from './pages/SettingsPage';
import { getTodayKey } from './lib/dates';
import type { NavTab, SyncState } from './types';

function WorkspaceApp() {
  const { user, profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const todayKey = getTodayKey();
  const pwa = usePWAInstall();

  const routinesState = useRoutines(user?.uid, todayKey);
  const habitsState = useHabits(user?.uid, todayKey);
  const goalsState = useGoals(user?.uid);

  if (!user) return null;

  const combinedSyncState: SyncState =
    routinesState.syncState === 'offline' ||
    habitsState.syncState === 'offline' ||
    goalsState.syncState === 'offline'
      ? 'offline'
      : routinesState.syncState === 'syncing' ||
          habitsState.syncState === 'syncing' ||
          goalsState.syncState === 'syncing'
        ? 'syncing'
        : 'live';

  const displayName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'User';

  return (
    <ThemeProvider isSupporter={Boolean(profile?.isSupporter)}>
      <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      syncState={combinedSyncState}
      profile={profile}
      email={user.email || ''}
      canInstall={pwa.canInstall}
      onInstall={pwa.promptInstall}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage
          displayName={displayName}
          todayRoutines={routinesState.todayRoutines}
          routineCompletedIds={routinesState.completedIds}
          onToggleRoutine={routinesState.toggleRoutineComplete}
          todayHabits={habitsState.todayHabits}
          habitCompletedIds={habitsState.completedIds}
          onToggleHabit={habitsState.toggleHabitComplete}
          activeGoals={goalsState.activeGoals}
          onNavigate={setActiveTab}
        />
      )}

      {activeTab === 'routines' && (
        <RoutinesPage
          routines={routinesState.routines}
          todayRoutines={routinesState.todayRoutines}
          completedIds={routinesState.completedIds}
          onToggleComplete={routinesState.toggleRoutineComplete}
          onAdd={routinesState.addRoutine}
          onUpdate={routinesState.updateRoutine}
          onDelete={routinesState.deleteRoutine}
        />
      )}

      {activeTab === 'habits' && (
        <HabitsPage
          habits={habitsState.habits}
          completedIds={habitsState.completedIds}
          logsByDate={habitsState.logsByDate}
          last7Keys={habitsState.last7Keys}
          onToggleComplete={habitsState.toggleHabitComplete}
          onAdd={habitsState.addHabit}
          onUpdate={habitsState.updateHabit}
          onDelete={habitsState.deleteHabit}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsPage
          weeklyGoals={goalsState.weeklyGoals}
          longTermGoals={goalsState.longTermGoals}
          onAdd={goalsState.addGoal}
          onUpdate={goalsState.updateGoal}
          onAdjustProgress={goalsState.adjustProgress}
          onToggleMilestone={goalsState.toggleMilestone}
          onDelete={goalsState.deleteGoal}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          profile={profile}
          email={user.email || ''}
          uid={user.uid}
          canInstall={pwa.canInstall}
          isInstalled={pwa.isInstalled}
          onInstall={pwa.promptInstall}
          onSignOut={signOut}
          routines={routinesState.routines}
          habits={habitsState.habits}
          goals={goalsState.goals}
        />
      )}
      </AppShell>
    </ThemeProvider>
  );
}

export default function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 text-zinc-400">
        <Loader2 className="mb-3 h-7 w-7 animate-spin text-emerald-400" />
        <span className="text-xs font-medium tracking-wider uppercase">Loading NEXUS OS…</span>
      </div>
    );
  }

  return user ? <WorkspaceApp /> : <AuthPage />;
}
