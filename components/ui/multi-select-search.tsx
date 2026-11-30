'use client';

import { useMemo, useState } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { AppIcon } from './icon';
import styles from './multi-select-search.module.scss';

export type MultiSelectOption = { id: string; label: string; avatar?: string };

type Props = {
  options: MultiSelectOption[];
  defaultValue?: string[];
  name: string;
  searchLabel: string;
  placeholder: string;
  emptyLabel: string;
  selectedLabel: (count: number, names: string) => string;
};

export function MultiSelectSearch({ options, defaultValue = [], name, searchLabel, placeholder, emptyLabel, selectedLabel }: Props) {
  const [selectedIds, setSelectedIds] = useState(defaultValue);
  const [query, setQuery] = useState('');
  const selected = options.filter(option => selectedIds.includes(option.id));
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return options;
    return options.filter(option => option.label.toLocaleLowerCase().includes(search));
  }, [options, query]);
  const names = selected.slice(0, 2).map(option => option.label).join(', ');

  return <>
    <Combobox.Root<MultiSelectOption, true>
      multiple
      items={options}
      filteredItems={filtered}
      value={selected}
      onValueChange={next => setSelectedIds(next.map(option => option.id))}
      inputValue={query}
      onInputValueChange={setQuery}
      onOpenChangeComplete={open => { if (!open) setQuery(''); }}
      itemToStringLabel={option => option.label}
      itemToStringValue={option => option.id}
      isItemEqualToValue={(option, value) => option.id === value.id}
      filter={null}
    >
      <Combobox.Trigger className={styles.trigger} aria-label={searchLabel}>
        <span className={styles.triggerValue}>{selected.length ? selectedLabel(selected.length, names) : placeholder}</span>
        <AppIcon name="chevron-down" className={styles.chevron}/>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner className={styles.positioner} sideOffset={5}>
          <Combobox.Popup className={styles.popup}>
            <div className={styles.searchBox}>
              <AppIcon name="search"/>
              <Combobox.Input className={styles.searchInput} aria-label={searchLabel} placeholder={placeholder} autoComplete="off"/>
              {query&&<Combobox.Clear className={styles.clear} aria-label={searchLabel}><AppIcon name="x"/></Combobox.Clear>}
            </div>
            <Combobox.Empty><p className={styles.empty}>{emptyLabel}</p></Combobox.Empty>
            <Combobox.List className={styles.list}>
              {(option: MultiSelectOption) => <Combobox.Item key={option.id} value={option} className={styles.option}>
                <span className={styles.checkbox}><Combobox.ItemIndicator><AppIcon name="check"/></Combobox.ItemIndicator></span>
                {option.avatar&&<img className={styles.avatar} src={option.avatar} alt=""/>}
                <span className={styles.optionLabel}>{option.label}</span>
              </Combobox.Item>}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    {selectedIds.map(id => <input key={id} type="hidden" name={name} value={id}/>)}
  </>;
}
