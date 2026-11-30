import { AppIcon } from './icon';
import { Input, type InputProps } from './input';
import styles from './search-input.module.scss';

type SearchInputProps = InputProps & { containerClassName?: string };

function SearchInput({ containerClassName, ...props }: SearchInputProps) {
  return (
    <label className={[styles.search, containerClassName].filter(Boolean).join(' ')}>
      <AppIcon name="search" size={1.05} />
      <Input type="text" role="searchbox" {...props} />
    </label>
  );
}

export { SearchInput };
