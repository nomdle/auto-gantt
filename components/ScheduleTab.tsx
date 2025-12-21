import React, { useState } from 'react';
import { Task, Member, Role, ScheduledTask, HolidaysMap } from '../types';
import GanttChart from './GanttChart';
import { generateScheduleLocally, generateScheduleWithAI } from '../services/scheduler';
import { Plus, Trash2, Calendar, Play, Download, Loader2 } from 'lucide-react';
import { toLocalDateString, parseLocalDateString } from '../utils/dateUtils';

interface ScheduleTabProps {
  members: Member[];
  tasks: Task[];
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>;
  startDate: Date;
  setStartDate: (date: Date) => void;
  aiAgentUrl: string;
  scheduledTasks: ScheduledTask[];
  setScheduledTasks: (tasks: ScheduledTask[]) => void;
  holidays: HolidaysMap;
  isGenerating: boolean;
  setIsGenerating: (v: boolean) => void;
}

const ScheduleTab: React.FC<ScheduleTabProps> = ({
  members,
  tasks,
  setTasks,
  startDate,
  setStartDate,
  aiAgentUrl,
  scheduledTasks,
  setScheduledTasks,
  holidays,
  isGenerating,
  setIsGenerating
}) => {
  
  const addTask = () => {
    const newTask: Task = {
      id: crypto.randomUUID(),
      name: `Task ${tasks.length + 1}`,
      role: Role.BE,
      cost: 1.0,
      dependencyId: 'NONE',
    };
    setTasks([...tasks, newTask]);
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const updateTask = (id: string, field: keyof Task, value: any) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    // Tiny delay to allow UI to render loading state
    setTimeout(async () => {
      let results: ScheduledTask[] = [];
      if (aiAgentUrl.trim()) {
        results = await generateScheduleWithAI(aiAgentUrl, members, tasks, startDate, holidays);
      } else {
        results = generateScheduleLocally(members, tasks, startDate, holidays);
      }
      setScheduledTasks(results);
      setIsGenerating(false);
    }, 500);
  };

  const handleExportJson = () => {
    if (scheduledTasks.length === 0) return;
    
    const exportData = scheduledTasks.map(t => ({
      taskName: t.taskName,
      memberName: t.memberName,
      startDate: toLocalDateString(t.startDate),
      endDate: toLocalDateString(t.endDate)
    }));
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schedule_${toLocalDateString(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      
      {/* Controls */}
      <section className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 flex flex-wrap gap-4 items-end justify-between">
        <div className="space-y-2">
          <label className="block text-sm font-bold text-slate-700 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> スケジュール開始日
          </label>
          <input 
            type="date"
            value={toLocalDateString(startDate)}
            onChange={(e) => setStartDate(parseLocalDateString(e.target.value))}
            className="p-2 border border-slate-300 rounded text-slate-900 bg-white hover:border-indigo-400 focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleExportJson}
            disabled={scheduledTasks.length === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded font-medium border
              ${scheduledTasks.length === 0 
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed' 
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}
          >
            <Download className="w-4 h-4" /> JSON出力
          </button>
          
          <button
            onClick={handleGenerate}
            disabled={isGenerating || tasks.length === 0}
            className={`flex items-center gap-2 px-6 py-2 rounded font-bold shadow-sm transition-all
              ${isGenerating 
                ? 'bg-indigo-300 text-white cursor-wait' 
                : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-md'}`}
          >
            {isGenerating ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> 作成中...</>
            ) : (
              <><Play className="w-4 h-4" /> スケジュール作成</>
            )}
          </button>
        </div>
      </section>

      {/* Task Input Section */}
      <section className="bg-white p-6 rounded-lg shadow-sm border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800 mb-4">タスク一覧</h3>
        <div className="space-y-3">
           <div className="grid grid-cols-1 md:grid-cols-12 gap-4 px-2 mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <div className="md:col-span-4">タスク名</div>
              <div className="md:col-span-2">分野</div>
              <div className="md:col-span-2">工数 (日)</div>
              <div className="md:col-span-3">依存関係</div>
              <div className="md:col-span-1"></div>
           </div>
           
           {tasks.map((task) => (
             <div key={task.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-3 bg-slate-50 rounded border border-slate-100">
                <div className="md:col-span-4">
                   <input 
                      type="text" 
                      value={task.name}
                      onChange={(e) => updateTask(task.id, 'name', e.target.value)}
                      placeholder="タスク名を入力"
                      className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                   />
                </div>
                <div className="md:col-span-2">
                   <select 
                      value={task.role}
                      onChange={(e) => updateTask(task.id, 'role', e.target.value)}
                      className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                   >
                     <option value={Role.FE}>FE</option>
                     <option value={Role.BE}>BE</option>
                   </select>
                </div>
                <div className="md:col-span-2">
                   <input 
                      type="number" 
                      min="0.5" 
                      step="0.5"
                      value={task.cost}
                      onChange={(e) => updateTask(task.id, 'cost', parseFloat(e.target.value))}
                      className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                   />
                </div>
                <div className="md:col-span-3">
                   <select 
                      value={task.dependencyId}
                      onChange={(e) => updateTask(task.id, 'dependencyId', e.target.value)}
                      className="w-full p-2 rounded border border-slate-300 bg-white text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                   >
                     <option value="NONE">なし</option>
                     {tasks.filter(t => t.id !== task.id).map(t => (
                       <option key={t.id} value={t.id}>{t.name}</option>
                     ))}
                   </select>
                </div>
                <div className="md:col-span-1 flex justify-end">
                   <button onClick={() => removeTask(task.id)} className="text-red-400 hover:text-red-600 p-2">
                     <Trash2 className="w-5 h-5" />
                   </button>
                </div>
             </div>
           ))}
        </div>
        
        <button
          onClick={addTask}
          className="mt-4 flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 font-medium rounded hover:bg-indigo-100 transition-colors"
        >
          <Plus className="w-4 h-4" /> タスク追加
        </button>
      </section>

      {/* Gantt Chart View */}
      <section>
        <h3 className="text-lg font-bold text-slate-800 mb-2">スケジュール表</h3>
        <GanttChart 
          scheduledTasks={scheduledTasks} 
          projectStartDate={startDate} 
          holidays={holidays}
        />
      </section>

    </div>
  );
};

export default ScheduleTab;