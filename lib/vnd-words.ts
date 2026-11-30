const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const scales = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

export function vndInWords(amount: number): string {
  if (!Number.isSafeInteger(amount) || amount < 0) return '';
  if (amount === 0) return 'Không đồng';

  const groups = [];
  for (let remaining = amount; remaining > 0; remaining = Math.floor(remaining / 1000)) {
    groups.push(remaining % 1000);
  }

  const words: string[] = [];
  for (let index = groups.length - 1; index >= 0; index--) {
    const group = groups[index];
    if (!group) continue;
    const hundreds = Math.floor(group / 100);
    const tens = Math.floor(group / 10) % 10;
    const units = group % 10;
    const readHundreds = hundreds > 0 || index < groups.length - 1;
    if (readHundreds) words.push(digits[hundreds], 'trăm');
    if (tens > 1) words.push(digits[tens], 'mươi');
    if (tens === 1) words.push('mười');
    if (tens === 0 && units > 0 && readHundreds) words.push('lẻ');
    if (units === 1 && tens > 1) words.push('mốt');
    else if (units === 5 && tens > 0) words.push('lăm');
    else if (units > 0) words.push(digits[units]);
    if (scales[index]) words.push(scales[index]);
  }
  const text = words.join(' ');
  return text[0].toUpperCase() + text.slice(1) + ' đồng';
}
