import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'indianCurrency',
  standalone: true
})
export class IndianCurrencyPipe implements PipeTransform {
  transform(value: number | string | null | undefined, hideSymbol: boolean = false): string {
    if (value === null || value === undefined || value === '') return '₹0';
    
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '₹0';

    const isNegative = num < 0;
    const absVal = Math.abs(num);
    
    // Split integer and decimal parts
    const [intPart, decPart] = absVal.toFixed(2).split('.');
    
    // Indian grouping: last 3 digits, then groups of 2 digits
    let lastThree = intPart.substring(intPart.length - 3);
    const otherNumbers = intPart.substring(0, intPart.length - 3);
    if (otherNumbers !== '') {
      lastThree = ',' + lastThree;
    }
    const formattedInt = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
    
    // Omit .00 if whole number for clean wholesale presentation
    const formatted = decPart === '00' ? formattedInt : `${formattedInt}.${decPart}`;
    const sign = isNegative ? '-' : '';
    const prefix = hideSymbol ? '' : '₹';

    return `${sign}${prefix}${formatted}`;
  }
}
