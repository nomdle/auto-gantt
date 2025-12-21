import { HolidaysMap, HolidayData } from '../types';

const HOLIDAY_API_URL = 'https://api.national-holidays.jp/all';

export const fetchHolidays = async (): Promise<HolidaysMap> => {
  try {
    const response = await fetch(HOLIDAY_API_URL);
    if (!response.ok) {
      throw new Error('Failed to fetch holidays');
    }
    const data: HolidayData[] = await response.json();
    
    const map: HolidaysMap = {};
    data.forEach((holiday) => {
      map[holiday.date] = holiday.name;
    });
    
    return map;
  } catch (error) {
    console.error("Error fetching holidays:", error);
    // Return empty map or basic hardcoded backup if critical
    return {};
  }
};