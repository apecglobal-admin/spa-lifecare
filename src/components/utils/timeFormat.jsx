import { format, parseISO, isValid } from "date-fns";

// Get time format from settings (will be set by SystemSettingsContext)
let globalTimeFormat = '24h'; // default

export const setGlobalTimeFormat = (timeFormat) => {
  globalTimeFormat = timeFormat;
};

export const getGlobalTimeFormat = () => {
  return globalTimeFormat;
};

// Format time string based on global setting
export const formatTime = (timeString, customFormat = null) => {
  if (!timeString) return '';
  
  const format12h = customFormat === '12h' || (customFormat === null && globalTimeFormat === '12h');
  
  try {
    // Handle different time formats
    let timeToFormat;
    
    if (timeString.includes('T')) {
      // ISO string format
      timeToFormat = parseISO(timeString);
    } else if (timeString.includes(':')) {
      // Time string format (HH:mm or HH:mm:ss)
      const today = new Date();
      const [hours, minutes, seconds = 0] = timeString.split(':').map(Number);
      timeToFormat = new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes, seconds);
    } else {
      return timeString; // Return as-is if can't parse
    }
    
    if (!isValid(timeToFormat)) {
      return timeString;
    }
    
    return format(timeToFormat, format12h ? 'h:mm a' : 'HH:mm');
  } catch (error) {
    console.warn('Error formatting time:', timeString, error);
    return timeString;
  }
};

// Format datetime string based on global setting - NOW ONLY RETURNS TIME
export const formatDateTime = (dateTimeString, customFormat = null) => {
  if (!dateTimeString) return '';
  
  const format12h = customFormat === '12h' || (customFormat === null && globalTimeFormat === '12h');
  
  try {
    const dateTime = parseISO(dateTimeString);
    if (!isValid(dateTime)) {
      return dateTimeString;
    }
    
    const timeFormat = format12h ? 'h:mm a' : 'HH:mm';
    
    return format(dateTime, timeFormat); // Only return time part
  } catch (error) {
    console.warn('Error formatting datetime:', dateTimeString, error);
    return dateTimeString;
  }
};

// Convert time from 24h to 12h format for display
export const convertTo12h = (time24h) => {
  if (!time24h) return '';
  
  try {
    const [hours, minutes] = time24h.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return format(date, 'h:mm a');
  } catch (error) {
    return time24h;
  }
};

// Convert time from 12h to 24h format for storage
export const convertTo24h = (time12h) => {
  if (!time12h) return '';
  
  try {
    const date = new Date(`1970-01-01 ${time12h}`);
    if (isValid(date)) {
      return format(date, 'HH:mm');
    }
    return time12h;
  } catch (error) {
    return time12h;
  }
};