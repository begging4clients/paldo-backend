// 150000 centavos -> "₱1,500.00"
export const peso = (cents: number) =>
  `₱${(cents / 100).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
