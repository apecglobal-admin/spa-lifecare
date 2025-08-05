
import React, { createContext, useContext, useState, useEffect } from 'react';
import { Notification } from '@/api/entities';
import { Appointment } from '@/api/entities';
import { User } from '@/api/entities';
import { useAuth } from '../auth/AuthProvider';
import { useBranch } from '../branch/BranchContext';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, lifeCareUser } = useAuth();
  const { selectedBranch } = useBranch();
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(false);

  // Check if Notification entity exists and is accessible
  useEffect(() => {
    const checkNotificationEntity = async () => {
      try {
        await Notification.list();
        setIsNotificationEnabled(true);
      } catch (error) {
        console.warn('Notification entity not available or accessible:', error);
        setIsNotificationEnabled(false);
      }
    };
    
    if (user) {
      checkNotificationEntity();
    }
  }, [user]);

  // Check for upcoming appointments every minute
  useEffect(() => {
    if (!user || !selectedBranch || !isNotificationEnabled) return;

    const checkUpcomingAppointments = async () => {
      try {
        const now = new Date();
        const fiveMinutesLater = new Date(now.getTime() + 5 * 60 * 1000);
        
        const appointments = await Appointment.filter({
          branch_id: selectedBranch.id,
          status: 'confirmed'
        });

        const upcomingAppointments = appointments.filter(apt => {
          if (!apt.appointment_date || !apt.start_time) return false;
          const appointmentDateTime = new Date(`${apt.appointment_date}T${apt.start_time}`);
          return appointmentDateTime >= now && appointmentDateTime <= fiveMinutesLater;
        });

        if (upcomingAppointments.length > 0) {
          const usersToNotify = await User.filter({ branch_id: selectedBranch.id });
          const adminUser = await User.filter({ email: 'apecglobal.adm@gmail.com' });
          const allRelevantUsers = [...usersToNotify, ...adminUser.filter(au => !usersToNotify.some(u => u.id === au.id))];

          for (const appointment of upcomingAppointments) {
            // Check if notification already exists
            const existingNotifications = await Notification.filter({
              appointment_id: appointment.id,
              type: 'appointment_reminder'
            });

            if (existingNotifications.length === 0) {
              // Create notifications for each relevant user
              for (const notifyUser of allRelevantUsers) {
                await Notification.create({
                  user_id: notifyUser.id,
                  title: 'Nhắc hẹn: Khách sắp đến',
                  message: `Khách hàng ${appointment.customer_name} sẽ đến trong 5 phút lúc ${appointment.start_time} cho dịch vụ ${appointment.service_name}.`,
                  type: 'appointment_reminder',
                  appointment_id: appointment.id,
                  priority: 'high',
                  branch_id: selectedBranch.id,
                  created_at: new Date().toISOString()
                });
              }
            }
          }
        }
      } catch (error) {
        console.error('Lỗi kiểm tra lịch hẹn sắp tới:', error);
      }
    };

    // Check immediately
    checkUpcomingAppointments();
    
    // Then check every 5 minutes
    const interval = setInterval(checkUpcomingAppointments, 300000); // Changed from 60000 to 300000 (5 minutes)
    
    return () => clearInterval(interval);
  }, [user, selectedBranch, isNotificationEnabled]);

  // Load user notifications
  useEffect(() => {
    if (!user || !isNotificationEnabled) return;
    
    const loadNotifications = async () => {
      try {
        const userNotifications = await Notification.filter(
          { user_id: user.id }, 
          '-created_at', 
          50
        );
        setNotifications(userNotifications);
        setUnreadCount(userNotifications.filter(n => !n.is_read).length);
      } catch (error) {
        console.error('Lỗi tải thông báo:', error);
        // Fallback to empty state instead of throwing error
        setNotifications([]);
        setUnreadCount(0);
      }
    };

    loadNotifications();
    
    // Poll for new notifications every 2 minutes only if notifications are enabled
    const interval = setInterval(loadNotifications, 120000); // Changed from 30000 to 120000 (2 minutes)
    
    return () => clearInterval(interval);
  }, [user, isNotificationEnabled]);

  const markAsRead = async (notificationId) => {
    if (!isNotificationEnabled) return;
    
    try {
      await Notification.update(notificationId, { is_read: true });
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Lỗi đánh dấu đã đọc:', error);
    }
  };

  const markAllAsRead = async () => {
    if (!isNotificationEnabled) return;
    
    try {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      await Promise.all(
        unreadNotifications.map(n => Notification.update(n.id, { is_read: true }))
      );
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Lỗi đánh dấu tất cả đã đọc:', error);
    }
  };

  const value = {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    isNotificationEnabled
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
