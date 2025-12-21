import { Member, Task, ScheduledTask, HolidaysMap, Role } from '../types';
import { toLocalDateString } from '../utils/dateUtils';

// Helper to check if a date is a non-working day
export const isNonWorkingDay = (date: Date, holidays: HolidaysMap): boolean => {
  const day = date.getDay();
  // Ensure we are checking the local date string for holiday map
  const dateStr = toLocalDateString(date);
  
  // Sunday (0) or Saturday (6)
  if (day === 0 || day === 6) return true;
  // Holiday
  if (holidays[dateStr]) return true;
  
  return false;
};

// Add working days to a date. 
// Duration is in "days" (e.g., 2.5 days).
// Returns the end datetime with precision.
export const calculateEndDate = (startDate: Date, durationDays: number, holidays: HolidaysMap): Date => {
  let remaining = durationDays;
  let current = new Date(startDate);
  
  // Iterate until we have consumed all duration
  // We process in granular steps or day-by-day logic
  // To support 0.1 granularity properly, we handle time.
  // 1.0 day = 24 hours (conceptually for the chart)
  
  while (remaining > 0.0001) {
    // Check if current day is non-working
    if (isNonWorkingDay(current, holidays)) {
      // Move to start of next day
      current.setHours(0, 0, 0, 0);
      current.setDate(current.getDate() + 1);
      continue;
    }

    // Working day.
    // Calculate how much of this day is left.
    // Full day ms
    const msInDay = 24 * 60 * 60 * 1000;
    // Current time in ms from start of day
    const currentMs = current.getHours() * 3600000 + current.getMinutes() * 60000 + current.getSeconds() * 1000;
    // Fraction of day remaining (0.0 to 1.0)
    const fractionLeft = Math.max(0, 1.0 - (currentMs / msInDay));

    if (fractionLeft <= 0.0001) {
      // Effectively end of day, move to next
      current.setHours(0, 0, 0, 0);
      current.setDate(current.getDate() + 1);
      continue;
    }

    // Determine how much we can consume
    const deduction = Math.min(remaining, fractionLeft);
    
    // Add time to current
    const msToAdd = deduction * msInDay;
    current.setTime(current.getTime() + msToAdd);
    
    remaining -= deduction;
  }
  
  return current;
};

// Local Heuristic Scheduler
export const generateScheduleLocally = (
  members: Member[],
  tasks: Task[],
  projectStartDate: Date,
  holidays: HolidaysMap
): ScheduledTask[] => {
  // 1. Sort tasks by dependency (Topology sort simplified)
  // Tasks with no dependencies come first.
  // If B depends on A, A must be processed first.
  
  const sortedTasks: Task[] = [];
  const visited = new Set<string>();
  const taskMap = new Map(tasks.map(t => [t.id, t]));

  const visit = (taskId: string) => {
    if (visited.has(taskId)) return;
    const t = taskMap.get(taskId);
    if (!t) return;

    if (t.dependencyId !== 'NONE') {
      visit(t.dependencyId);
    }
    visited.add(taskId);
    sortedTasks.push(t);
  };

  tasks.forEach(t => visit(t.id));

  // 2. Schedule
  const results: ScheduledTask[] = [];
  const memberAvailability: Record<string, Date> = {}; // MemberID -> Next Available Date

  // Initialize availability to project start date
  members.forEach(m => {
    // Ensure start date is a working day
    let start = new Date(projectStartDate);
    start.setHours(0, 0, 0, 0); // Normalize to start of day
    
    while (isNonWorkingDay(start, holidays)) {
      start.setDate(start.getDate() + 1);
      start.setHours(0, 0, 0, 0);
    }
    memberAvailability[m.id] = start;
  });

  for (const task of sortedTasks) {
    // Find eligible members based on Role
    const eligibleMembers = members.filter(m => 
      m.role === Role.ALL || m.role === task.role
    );

    if (eligibleMembers.length === 0) {
      console.warn(`No eligible member for task ${task.name}`);
      continue;
    }

    // Determine earliest start date based on Dependency
    let dependencyEndDate = new Date(projectStartDate);
    dependencyEndDate.setHours(0, 0, 0, 0);

    if (task.dependencyId !== 'NONE') {
      const depTask = results.find(r => r.taskId === task.dependencyId);
      if (depTask) {
        // Start immediately after dependency finishes
        dependencyEndDate = new Date(depTask.endDate);
      }
    }

    // Find best member (earliest finish time)
    let bestMember: Member | null = null;
    let bestStartDate: Date | null = null;
    let bestEndDate: Date | null = null;

    for (const member of eligibleMembers) {
      // Earliest this member can start is max(memberAvailability, dependencyEndDate)
      let potentialStart = new Date(
        Math.max(memberAvailability[member.id].getTime(), dependencyEndDate.getTime())
      );

      // Ensure potentialStart is a working day (or move to next working moment)
      // Logic inside calculateEndDate handles skipping non-working days during duration,
      // but we must ensure we start on a valid moment or skip to next valid day if currently non-working.
      // E.g. if dependency ended on Friday 18:00 (which is valid), but next moment is Sat (invalid),
      // we must jump to Mon.
      
      // Simple check: if current time is on a non-working day, move to next working day 00:00
      // If current time is OK (e.g. Fri 12:00), we keep it.
      while (isNonWorkingDay(potentialStart, holidays)) {
        potentialStart.setHours(0, 0, 0, 0);
        potentialStart.setDate(potentialStart.getDate() + 1);
      }

      // Calculate Duration
      // Duration = Task Cost / Capacity
      // e.g. Cost 1.0 / Capacity 0.5 = 2.0 days
      const realDurationDays = task.cost / member.capacity;
      
      const potentialEnd = calculateEndDate(potentialStart, realDurationDays, holidays);

      if (!bestEndDate || potentialEnd < bestEndDate) {
        bestEndDate = potentialEnd;
        bestStartDate = potentialStart;
        bestMember = member;
      }
    }

    if (bestMember && bestStartDate && bestEndDate) {
      results.push({
        taskId: task.id,
        taskName: task.name,
        memberId: bestMember.id,
        memberName: bestMember.name,
        startDate: bestStartDate,
        endDate: bestEndDate,
        workDaysDuration: task.cost / bestMember.capacity
      });

      // Update member availability
      // Next available is exactly when the task ends.
      // This allows the next task to start on the same day (e.g. afternoon).
      memberAvailability[bestMember.id] = new Date(bestEndDate);
    }
  }

  return results;
};

// AI Agent Integration (Mock/Structure)
export const generateScheduleWithAI = async (
  url: string,
  members: Member[],
  tasks: Task[],
  startDate: Date,
  holidays: HolidaysMap
): Promise<ScheduledTask[]> => {
  
  // Construct a prompt
  const prompt = {
    system: "You are a project scheduling assistant. Output JSON only.",
    user: `
      Project Start: ${toLocalDateString(startDate)}
      Holidays: ${JSON.stringify(Object.keys(holidays))}
      Members: ${JSON.stringify(members)}
      Tasks: ${JSON.stringify(tasks)}
      
      Assign tasks to members based on roles (FE tasks to FE/ALL, BE to BE/ALL).
      Respect dependencies.
      Calculate start and end dates.
      Return a JSON array of objects with keys: taskId, taskName, memberId, memberName, startDate, endDate.
      Dates in YYYY-MM-DD format.
    `
  };

  try {
    // Assumption: The URL points to an OpenAI-compatible /v1/chat/completions endpoint
    // commonly used by LM Studio, Ollama, etc.
    const response = await fetch(`${url}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: "local-model", // Usually ignored by local runners or specific model needed
        messages: [
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user }
        ],
        temperature: 0.1
      })
    });

    if (!response.ok) {
      throw new Error(`AI Agent Error: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Parse JSON from markdown block if present
    const jsonStr = content.replace(/```json\n?|\n?```/g, '');
    const parsedData = JSON.parse(jsonStr);

    // Convert string dates to Date objects and validate
    // This part assumes the AI followed instructions perfectly.
    // In a real app, strict schema validation (Zod) is needed.
    
    return parsedData.map((item: any) => ({
      ...item,
      startDate: new Date(item.startDate),
      endDate: new Date(item.endDate),
      workDaysDuration: 1 // simplified for AI return
    }));

  } catch (e) {
    console.error("AI Generation failed, falling back to local:", e);
    alert(`AI Generation failed (${e instanceof Error ? e.message : 'Unknown'}). Falling back to local algorithm.`);
    return generateScheduleLocally(members, tasks, startDate, holidays);
  }
};