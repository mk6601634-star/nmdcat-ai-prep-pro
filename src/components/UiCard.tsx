import React from 'react';

interface UiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'glass' | 'clay' | 'neu';
  interactive?: boolean;
}

export const UiCard: React.FC<UiCardProps> = ({
  children,
  className = '',
  variant = 'glass',
  interactive = false,
  ...rest
}) => {
  const baseClass =
    variant === 'clay'
      ? 'clay-card'
      : variant === 'neu'
      ? 'neu-well rounded-2xl'
      : interactive
      ? 'glass-card-interactive rounded-3xl'
      : 'glass-surface rounded-3xl';

  return (
    <div className={`${baseClass} p-5 ${className}`} {...rest}>
      {children}
    </div>
  );
};

export default UiCard;
