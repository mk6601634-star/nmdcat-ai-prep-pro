import React from 'react';

interface UiCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  interactive?: boolean;
  tone?: 'neutral' | 'mint' | 'marigold' | 'coral' | 'buttercream' | 'lavender';
}

export const UiCard: React.FC<UiCardProps> = ({
  children,
  className = '',
  interactive = false,
  tone = 'neutral',
  ...rest
}) => {
  const toneClass =
    tone === 'mint'
      ? 'clay-block clay-mint'
      : tone === 'marigold'
      ? 'clay-block clay-marigold'
      : tone === 'coral'
      ? 'clay-block clay-coral'
      : tone === 'buttercream'
      ? 'clay-block clay-buttercream'
      : tone === 'lavender'
      ? 'clay-block clay-lavender'
      : interactive
      ? 'studio-card-interactive'
      : 'studio-card';

  return (
    <div className={`${toneClass} rounded-[1.35rem] p-5 ${className}`} {...rest}>
      {children}
    </div>
  );
};

export default UiCard;
