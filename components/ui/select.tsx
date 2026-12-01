'use client';

import { Select as SelectPrimitive } from '@base-ui/react/select';
import { AppIcon } from './icon';
import styles from './select.module.scss';

const Select = SelectPrimitive.Root;

function SelectTrigger({
  className,
  children,
  ...props
}: SelectPrimitive.Trigger.Props) {
  const classes = [styles.trigger, className].filter(Boolean).join(' ');

  return (
    <SelectPrimitive.Trigger data-slot="select-trigger" className={classes} {...props}>
      {children}
      <SelectPrimitive.Icon render={<AppIcon name="chevron-down" size={0.9} />} />
    </SelectPrimitive.Trigger>
  );
}

function SelectValue(props: SelectPrimitive.Value.Props) {
  return <SelectPrimitive.Value data-slot="select-value" className={styles.value} {...props} />;
}

function SelectContent({
  className,
  children,
  side = 'bottom',
  sideOffset = 4,
  align = 'start',
  alignItemWithTrigger = false,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<SelectPrimitive.Positioner.Props, 'align' | 'side' | 'sideOffset' | 'alignItemWithTrigger'>) {
  const classes = [styles.popup, className].filter(Boolean).join(' ');

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner className={styles.positioner} side={side} sideOffset={sideOffset} align={align} alignItemWithTrigger={alignItemWithTrigger}>
        <SelectPrimitive.Popup data-slot="select-content" className={classes} {...props}>
          <SelectPrimitive.List className={styles.list}>{children}</SelectPrimitive.List>
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  );
}

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={[styles.group, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

function SelectLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={[styles.label, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={[styles.item, className].filter(Boolean).join(' ')}
      {...props}
    >
      <SelectPrimitive.ItemText className={styles.itemText}>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={<span className={styles.itemIndicator} />}
      >
        <AppIcon name="check" size={0.85} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={[styles.separator, className].filter(Boolean).join(' ')}
      {...props}
    />
  );
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue };
