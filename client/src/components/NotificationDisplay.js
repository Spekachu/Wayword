import React from 'react';
import { useNotification } from '../contexts/NotificationContext';
import Toast from './Toast';

const NotificationDisplay = () => {
  const { notifications, removeNotification } = useNotification();

  return (
    <div className="fixed top-[calc(env(safe-area-inset-top)+4rem)] lg:top-[calc(env(safe-area-inset-top)+6.75rem)] left-1/2 -translate-x-1/2 w-[min(calc(100vw-1.5rem),23rem)] flex flex-col items-center gap-2 z-50 pointer-events-none">
      {notifications.map((notification) => (
        <Toast
          key={notification.id}
          notification={notification}
          onClose={() => removeNotification(notification.id)}
        />
      ))}
    </div>
  );
};

export default NotificationDisplay;