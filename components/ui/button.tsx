import { Button as ButtonPrimitive } from '@base-ui/react/button';
import type { ComponentProps } from 'react';
import styles from './button.module.scss';

type ButtonProps = Omit<ComponentProps<typeof ButtonPrimitive>, 'className'> & {
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'small' | 'medium' | 'large' | 'icon';
};

function Button({
  className,
  variant = 'primary',
  size = 'medium',
  ...props
}: ButtonProps) {
  const classes = [styles.button, styles[variant], styles[size], className]
    .filter(Boolean)
    .join(' ');

  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={classes}
      {...props}
    />
  );
}

export { Button };
export type { ButtonProps };
