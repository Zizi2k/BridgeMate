import { Icon as IconifyIcon } from '@iconify/react';
import iconSet from '@/lib/iconify/lucide.json';

type IconName = keyof typeof iconSet.icons;

function AppIcon({
  name,
  size = 1,
  title,
  className,
}: {
  name: IconName;
  size?: number;
  title?: string;
  className?: string;
}) {
  const icon = iconSet.icons[name];

  return (
    <IconifyIcon
      icon={{ ...icon, width: iconSet.width, height: iconSet.height }}
      width={`${size}em`}
      height={`${size}em`}
      className={className}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? 'img' : undefined}
      focusable="false"
    />
  );
}

export { AppIcon };
export type { IconName };
