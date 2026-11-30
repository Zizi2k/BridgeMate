'use client';

import { useMemo, useState } from 'react';
import { Combobox } from '@base-ui/react/combobox';
import { AppIcon } from './icon';
import { useVietQrBanksQuery } from '@/lib/store/api';
import type { VietQrBank } from '@/lib/vietqr-bank-types';
import styles from './bank-combobox.module.scss';

type Props = { value: string; onChange: (bank: VietQrBank | null) => void };

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
}

export function BankCombobox({ value, onChange }: Props) {
  const { data: banks = [], isLoading, isError, refetch } = useVietQrBanksQuery();
  const [query, setQuery] = useState('');
  const selectedBank = banks.find(bank => bank.bin === value) ?? null;
  const items = useMemo(() => {
    const search = normalize(query);
    if (!search) return banks;
    return banks.filter(bank => normalize([bank.name, bank.shortName, bank.code, bank.bin].join(' ')).includes(search));
  }, [banks, query, selectedBank?.shortName]);

  return <div className={styles.root}>
    <label className={styles.label}>Tên ngân hàng</label>
    <Combobox.Root<VietQrBank> items={banks} filteredItems={items} value={selectedBank} inputValue={query} itemToStringLabel={bank => bank.shortName} itemToStringValue={bank => bank.bin} isItemEqualToValue={(bank, selected) => bank.bin === selected.bin} filter={null} onValueChange={bank => {onChange(bank);setQuery('');}} onInputValueChange={next => setQuery(next)} onOpenChangeComplete={open=>{if(!open)setQuery('')}}>
      <Combobox.Trigger className={styles.trigger} aria-label="Chọn ngân hàng">
        {selectedBank?<><img className={styles.selectedLogo} src={selectedBank.logo} alt=""/><span className={styles.selectedName}>{selectedBank.shortName}</span><small className={styles.selectedCode}>{selectedBank.code}</small></>:<span className={styles.placeholder}>Chọn ngân hàng</span>}
        <AppIcon name="chevron-down" className={styles.chevron}/>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner className={styles.positioner} sideOffset={5}>
      <Combobox.Popup className={styles.popup}>
            <div className={styles.search}><AppIcon name="search"/><Combobox.Input id="account-bank-search" className={styles.input} placeholder="Tìm tên, mã hoặc BIN…" autoComplete="off" autoFocus aria-label="Tìm kiếm ngân hàng"/>{query&&<Combobox.Clear className={styles.clear} aria-label="Xóa tìm kiếm"><AppIcon name="x"/></Combobox.Clear>}</div>
            <Combobox.Empty><div className={styles.empty}>{isLoading?'Đang tải danh sách ngân hàng…':isError?'Không tải được danh sách ngân hàng.':query?'Không tìm thấy ngân hàng phù hợp.':'Chưa có ngân hàng hỗ trợ chuyển khoản.'}{isError&&<button type="button" onClick={() => void refetch()}>Thử lại</button>}</div></Combobox.Empty>
            <Combobox.List className={styles.list}>{(bank: VietQrBank) => <Combobox.Item key={bank.bin} value={bank} className={styles.option}>
              <img className={styles.logo} src={bank.logo} alt="" loading="lazy"/><span className={styles.bankName}><strong>{bank.shortName}</strong><small>{bank.name}</small></span><small className={styles.code}>{bank.code}</small><Combobox.ItemIndicator className={styles.indicator}><AppIcon name="check"/></Combobox.ItemIndicator>
            </Combobox.Item>}</Combobox.List>
            {selectedBank&&<Combobox.Clear className={styles.clearSelection} onClick={() => {onChange(null);setQuery('');}}>{'Xóa lựa chọn'}</Combobox.Clear>}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
    <input type="hidden" name="bankBin" value={selectedBank?.bin || value}/><input type="hidden" name="bankName" value={selectedBank?.shortName||''}/>
    <small className={styles.hint}>{isError?'Không tải được danh sách VietQR. Vui lòng thử lại.':'Chỉ hiển thị ngân hàng hỗ trợ chuyển khoản qua VietQR.'}</small>
  </div>;
}
