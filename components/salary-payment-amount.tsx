import {useId} from 'react';
import {vndInWords} from '../lib/vnd-words';

const format = new Intl.NumberFormat('vi-VN');

export default function SalaryPaymentAmount({label, value, disabled, required, onChange}: {
  label: string;
  value: number;
  disabled: boolean;
  required: boolean;
  onChange: (amount: number) => void;
}) {
  const wordsId = useId();
  const formatted = value > 0 ? format.format(value) : '';
  return (
    <>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        aria-describedby={formatted ? wordsId : undefined}
        required={required}
        disabled={disabled}
        value={formatted}
        onPaste={event => {
          const pasted = event.clipboardData.getData('text').trim();
          if (!/^(?:[0-9]+|[0-9]{1,3}(?:\.[0-9]{3})+)$/.test(pasted)) event.preventDefault();
        }}
        onChange={event => {
          const input = event.currentTarget;
          const raw = input.value;
          if (!/^[0-9.]*$/.test(raw)) return;
          const amount = Number(raw.replaceAll('.', ''));
          if (!Number.isSafeInteger(amount)) return;

          const digitsBeforeCaret = raw.slice(0, input.selectionStart ?? raw.length).replaceAll('.', '').length;
          onChange(amount);
          requestAnimationFrame(() => {
            if (document.activeElement !== input) return;
            let position = 0;
            let digitCount = 0;
            while (position < input.value.length && digitCount < digitsBeforeCaret) {
              if (input.value[position] !== '.') digitCount++;
              position++;
            }
            input.setSelectionRange(position, position);
          });
        }}
      />
      {formatted && <small id={wordsId} style={{display:'block',marginTop:4}}>{vndInWords(value)}</small>}
    </>
  );
}
