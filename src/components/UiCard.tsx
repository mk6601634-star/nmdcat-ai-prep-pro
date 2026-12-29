import React from 'react';

interface UiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const UiCard: React.FC<UiCardProps> = ({ children, className = '', ...rest }) => {
  return (
    <div
      className={`bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 rounded-xl shadow-sm ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export default UiCard;
