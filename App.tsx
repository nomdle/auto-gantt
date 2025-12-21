import React, { useState, useEffect } from 'react';
import { Member, Task, Role, ScheduledTask, HolidaysMap } from './types';
import SettingsTab from './components/SettingsTab';
import ScheduleTab from './components/ScheduleTab';
import { fetchHolidays } from './services/holidayService';
import { Settings, Calendar } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [activeTab, setActiveTab] = useState<'settings' | 'schedule'>('settings');
  
  // Default Data
  const [members, setMembers] = useState<Member[]>([
    { id: 'm1', name: 'memberA', role: Role.FE, capacity: 0.8 },
    { id: 'm2', name: 'memberB', role: Role.BE, capacity: 0.6 },
  ]);
  
  const [tasks, setTasks] = useState<Task[]>([
    { id: 't1', name: 'task1', role: Role.FE, cost: 2.0, dependencyId: 'NONE' },
    { id: 't2', name: 'task2', role: Role.FE, cost: 1.0, dependencyId: 'NONE' },
    { id: 't3', name: 'task3', role: Role.BE, cost: 1.0, dependencyId: 'NONE' },
    { id: 't4', name: 'task4', role: Role.BE, cost: 2.0, dependencyId: 'NONE' },
  ]);

  const [aiAgentUrl, setAiAgentUrl] = useState<string>('');
  
  // Initialize start date to 2025-12-05 Local Time
  // Month is 0-indexed (11 = December)
  const [startDate, setStartDate] = useState<Date>(new Date(2025, 11, 5));
  
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);
  const [holidays, setHolidays] = useState<HolidaysMap>({});
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Initialize
  useEffect(() => {
    const loadHolidays = async () => {
      const data = await fetchHolidays();
      setHolidays(data);
    };
    loadHolidays();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-indigo-700 text-white p-4 shadow-md sticky top-0 z-50">
        <div className="container mx-auto flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight">AutoGantt Studio</h1>
          <div className="text-xs font-mono bg-indigo-800 px-2 py-1 rounded text-indigo-200">
             {Object.keys(holidays).length > 0 ? 'Japan Holidays Loaded' : 'Loading Holidays...'}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="container mx-auto p-4 md:p-8 max-w-6xl">
        
        {/* Tabs */}
        <div className="flex space-x-2 border-b-2 border-slate-200 mb-6">
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center gap-2 px-6 py-3 font-bold transition-all rounded-t-lg
              ${activeTab === 'settings' 
                ? 'bg-white border-x-2 border-t-2 border-slate-200 border-b-white text-indigo-600 -mb-[2px] shadow-[0_-2px_10px_-5px_rgba(0,0,0,0.1)]' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
          >
            <Settings className="w-4 h-4" /> 設定
          </button>
          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-2 px-6 py-3 font-bold transition-all rounded-t-lg
              ${activeTab === 'schedule' 
                ? 'bg-white border-x-2 border-t-2 border-slate-200 border-b-white text-indigo-600 -mb-[2px] shadow-[0_-2px_10px_-5px_rgba(0,0,0,0.1)]' 
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
          >
            <Calendar className="w-4 h-4" /> スケジュール
          </button>
        </div>

        {/* Content Area */}
        <div className="bg-white rounded-b-lg min-h-[600px] border-x border-b border-slate-200 shadow-sm relative overflow-hidden">
          {activeTab === 'settings' && (
            <SettingsTab
              members={members}
              setMembers={setMembers}
              aiAgentUrl={aiAgentUrl}
              setAiAgentUrl={setAiAgentUrl}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleTab
              members={members}
              tasks={tasks}
              setTasks={setTasks}
              startDate={startDate}
              setStartDate={setStartDate}
              aiAgentUrl={aiAgentUrl}
              scheduledTasks={scheduledTasks}
              setScheduledTasks={setScheduledTasks}
              holidays={holidays}
              isGenerating={isGenerating}
              setIsGenerating={setIsGenerating}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default App;