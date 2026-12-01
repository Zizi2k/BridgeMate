import { Input as InputPrimitive } from '@base-ui/react/input';
import type { ComponentProps } from 'react';
import styles from './input.module.scss';

type InputProps = ComponentProps<typeof InputPrimitive>;

function Input({ className, ...props }: InputProps) {
  const classes = [styles.input, className].filter(Boolean).join(' ');

  return <InputPrimitive data-slot="input" className={classes} {...props} />;
}

export { Input };
export type { InputProps };
