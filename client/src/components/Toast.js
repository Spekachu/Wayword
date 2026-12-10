import React from 'react';

const Toast = ({ notification, onClose }) => {
  const dotClass =
    notification.type === 'error'
      ? 'bg-rose-400'
      : notification.type === 'success'
      ? 'bg-emerald-400'
      : 'bg-amber-300';

  const borderAccent =
    notification.type === 'error'
      ? 'border-rose-300/35'
      : notification.type === 'success'
      ? 'border-emerald-300/35'
      : 'border-[rgb(var(--ww-border)/0.4)]';

  return (
    <div
      className={`pointer-events-auto max-w-full px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[rgb(var(--ww-bar-from)/0.88)] via-[rgb(var(--ww-bar-via)/0.82)] to-[rgb(var(--ww-bar-to)/0.88)] backdrop-blur-xl border ${borderAccent} shadow-xl shadow-black/45 text-white/95 text-xs sm:text-[13px] font-medium flex items-center justify-between gap-2.5 transition-all duration-300 ${
        notification.exiting ? 'opacity-0 -translate-y-2 scale-95' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
      <span className="leading-snug">{notification.message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-white/55 hover:text-white focus:outline-none text-base leading-none pl-1 shrink-0 transition-colors"
        aria-label="Close"
      >
        &times;
      </button>
    </div>
  );
};

export default Toast;