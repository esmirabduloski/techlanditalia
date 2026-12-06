import { minecraftLogo, pythonLogo, robloxLogo, scratchLogo } from '@/assets/logos';

interface CourseEmojiProps {
  emoji: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Di default il logo è decorativo (alt vuoto): accanto c'è sempre il nome del
   * corso, e ripeterlo farebbe leggere "Scratch Corso di Scratch" ai lettori di schermo.
   * Passa false quando il logo è l'unica indicazione del corso.
   */
  decorative?: boolean;
}

const sizeMap = {
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-9 h-9',
  xl: 'w-11 h-11',
};

const textSizeMap = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-3xl',
  xl: 'text-4xl',
};

const logoMap: Record<string, { src: string; alt: string }> = {
  '⛏️': { src: minecraftLogo, alt: 'Minecraft' },
  '🐍': { src: pythonLogo, alt: 'Python' },
  '🤖': { src: pythonLogo, alt: 'Python Avanzato' },
  '🧩': { src: scratchLogo, alt: 'Scratch' },
  '🐱': { src: scratchLogo, alt: 'Scratch' },
  '🏗️': { src: robloxLogo, alt: 'Roblox' },
  '🎮': { src: robloxLogo, alt: 'Roblox' },
  '🚀': { src: robloxLogo, alt: 'Roblox Avanzato' },
};

export function CourseEmoji({ emoji, className = '', size = 'md', decorative = true }: CourseEmojiProps) {
  // Normalize emoji by removing variant selectors (️ = \uFE0F) for reliable matching
  const normalized = emoji?.replace(/\uFE0F/g, '');
  const logo = logoMap[emoji] || Object.entries(logoMap).find(([key]) => key.replace(/\uFE0F/g, '') === normalized)?.[1];
  if (logo) {
    return (
      <img
        src={logo.src}
        alt={decorative ? '' : logo.alt}
        aria-hidden={decorative || undefined}
        loading="lazy"
        decoding="async"
        className={`${sizeMap[size]} object-contain ${className}`}
      />
    );
  }

  return (
    <span className={`${textSizeMap[size]} ${className}`} aria-hidden={decorative || undefined}>
      {emoji}
    </span>
  );
}
