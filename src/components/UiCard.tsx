import React from 'react';

interface UiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  interactive?: boolean;
}

export const UiCard: React.FC<UiCardProps> = ({
  children,
  className = '',
  interactive = false,
  ...rest
}) => {
  return (
    <div
      className={`${interactive ? 'glass-card-interactive' : 'glass-card'} p-5 rounded-2xl ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export default UiCard;
