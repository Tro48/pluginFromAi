export function range(start: number, end: number): string[] {
  start = Math.floor(start);
  end = Math.floor(end);

  if (isNaN(start) || isNaN(end)) {
    throw new Error('Аргументы должны быть числами');
  }

  const result: string[] = [];
  for (let i = start; i <= end; i++) {
    result.push(`${i}`);
  }
  return result;
}
