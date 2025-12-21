import React, { useMemo } from 'react';
import { ScheduledTask, HolidaysMap } from '../types';
import { toLocalDateString } from '../utils/dateUtils';

interface GanttChartProps {
  scheduledTasks: ScheduledTask[];
  projectStartDate: Date;
  holidays: HolidaysMap;
}

const GanttChart: React.FC<GanttChartProps> = ({
  scheduledTasks,
  projectStartDate,
  holidays,
}) => {
  // Constants for sizing
  const DAY_WIDTH = 60; // Pixels per day
  const SUB_CELLS = 10; // 10 cells per day
  const SUB_CELL_WIDTH = DAY_WIDTH / SUB_CELLS;
  
  // Calculate range
  const { minDate, maxDate, totalDays } = useMemo(() => {
    if (scheduledTasks.length === 0) {
      const end = new Date(projectStartDate);
      end.setDate(end.getDate() + 14); // Default 2 weeks view
      return { minDate: projectStartDate, maxDate: end, totalDays: 15 };
    }

    let min = new Date(projectStartDate);
    let max = new Date(projectStartDate);

    scheduledTasks.forEach(t => {
      if (t.startDate < min) min = new Date(t.startDate);
      if (t.endDate > max) max = new Date(t.endDate);
    });

    // Add buffer
    max.setDate(max.getDate() + 3);

    // Diff in days
    const diffTime = Math.abs(max.getTime() - min.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    return { minDate: min, maxDate: max, totalDays: diffDays };
  }, [scheduledTasks, projectStartDate]);

  // Generate Calendar Headers
  const days = useMemo(() => {
    const arr = [];
    const current = new Date(minDate);
    // Ensure we start at 00:00:00 local to avoid drift if input was weird
    current.setHours(0, 0, 0, 0);

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(current);
      // Use helper to get "YYYY-MM-DD" in local time
      const dateStr = toLocalDateString(d);
      const isHoliday = !!holidays[dateStr];
      const dayOfWeek = d.getDay(); // 0 Sun, 6 Sat
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      
      arr.push({
        date: d,
        yearMonth: `${d.getFullYear()}-${d.getMonth() + 1}`,
        day: d.getDate(),
        isNonWorking: isHoliday || isWeekend,
      });
      current.setDate(current.getDate() + 1);
    }
    return arr;
  }, [minDate, totalDays, holidays]);

  // Group tasks by Member
  const tasksByMember = useMemo(() => {
    const groups: Record<string, ScheduledTask[]> = {};
    scheduledTasks.forEach(t => {
      if (!groups[t.memberId]) groups[t.memberId] = [];
      groups[t.memberId].push(t);
    });
    return groups;
  }, [scheduledTasks]);

  // Helper to get position
  const getPosition = (date: Date) => {
    const diffTime = date.getTime() - minDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);
    return diffDays * DAY_WIDTH;
  };

  const getWidth = (start: Date, end: Date) => {
    const s = getPosition(start);
    const e = getPosition(end);
    // Ensure at least minimal width for very short tasks
    return Math.max(e - s, SUB_CELL_WIDTH); 
  };

  // Color palette for adjacent tasks
  const colors = [
    'bg-blue-500 border-blue-600',
    'bg-emerald-500 border-emerald-600',
    'bg-violet-500 border-violet-600',
    'bg-amber-500 border-amber-600',
    'bg-rose-500 border-rose-600',
  ];

  return (
    <div className="border border-slate-300 rounded-lg overflow-hidden bg-white shadow-sm mt-6 flex flex-col h-[500px]">
      {/* Scrollable Container */}
      <div className="overflow-auto gantt-scroll flex-1 relative">
        <div style={{ width: `${totalDays * DAY_WIDTH + 150}px` }} className="relative">
          
          {/* Header Row 1: Year-Month */}
          <div className="flex sticky top-0 z-20 bg-slate-100 border-b border-slate-300 h-8">
            <div className="w-[150px] flex-shrink-0 sticky left-0 z-30 bg-slate-100 border-r border-slate-300 px-2 flex items-center font-bold text-xs text-slate-600">
              年月
            </div>
            <div className="flex flex-1">
               {days.map((day, i) => (
                 <div key={i} style={{ width: DAY_WIDTH }} className="text-xs text-slate-500 border-r border-slate-200 flex items-center justify-center truncate">
                   {day.day === 1 || i === 0 ? day.yearMonth : ''}
                 </div>
               ))}
            </div>
          </div>

          {/* Header Row 2: Day */}
          <div className="flex sticky top-8 z-20 bg-slate-50 border-b border-slate-300 h-8">
            <div className="w-[150px] flex-shrink-0 sticky left-0 z-30 bg-slate-50 border-r border-slate-300 px-2 flex items-center font-bold text-xs text-slate-600 shadow-[4px_0_5px_-2px_rgba(0,0,0,0.1)]">
              日付 (担当者)
            </div>
            <div className="flex flex-1">
              {days.map((day, i) => (
                <div 
                  key={i} 
                  style={{ width: DAY_WIDTH }} 
                  className={`text-xs border-r border-slate-200 flex items-center justify-center font-medium
                    ${day.isNonWorking ? 'bg-slate-200 text-slate-400' : 'bg-white text-slate-700'}`}
                >
                  {day.day}
                </div>
              ))}
            </div>
          </div>

          {/* Grid Body */}
          <div className="relative">
            {/* Background Grid */}
            <div className="absolute inset-0 flex pl-[150px] pointer-events-none">
              {days.map((day, i) => (
                <div key={i} style={{ width: DAY_WIDTH }} className="h-full flex">
                  {/* 10 sub-cells */}
                  {Array.from({ length: 10 }).map((_, j) => (
                     <div 
                       key={j} 
                       style={{ width: '10%' }}
                       className={`h-full border-r border-slate-100 last:border-slate-200 
                         ${day.isNonWorking ? 'bg-slate-100/50' : ''}`}
                     />
                  ))}
                </div>
              ))}
            </div>

            {/* Rows */}
            {(Object.entries(tasksByMember) as [string, ScheduledTask[]][]).map(([memberId, tasks], rowIndex) => (
              <div key={memberId} className="flex h-16 border-b border-slate-200 relative group hover:bg-slate-50/50 transition-colors">
                {/* Row Label */}
                <div className="w-[150px] flex-shrink-0 sticky left-0 z-10 bg-white border-r border-slate-300 px-2 flex items-center text-sm font-semibold text-slate-700 shadow-[4px_0_5px_-2px_rgba(0,0,0,0.1)]">
                  {tasks[0]?.memberName || 'Unknown'}
                </div>

                {/* Bars Container */}
                <div className="relative flex-1 h-full">
                  {tasks.map((task, i) => (
                    <div
                      key={task.taskId}
                      style={{
                        left: `${getPosition(task.startDate)}px`,
                        width: `${getWidth(task.startDate, task.endDate)}px`,
                      }}
                      className={`absolute top-3 h-10 rounded border text-white text-[10px] flex items-center justify-center shadow-sm overflow-hidden whitespace-nowrap px-1 cursor-pointer transition-transform hover:scale-105 hover:z-20
                        ${colors[i % colors.length]}`}
                      title={`${task.taskName}
Start: ${task.startDate.toLocaleDateString()}
End: ${task.endDate.toLocaleDateString()}`}
                    >
                      {task.taskName}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Empty state if no rows */}
            {Object.keys(tasksByMember).length === 0 && (
              <div className="p-8 text-center text-slate-400">
                スケジュールを作成してください
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GanttChart;