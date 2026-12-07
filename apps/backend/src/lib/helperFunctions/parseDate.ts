import { BadRequestException } from '@nestjs/common';

export const parseDate = (dateString: string): Date => {
  if (!dateString || typeof dateString !== 'string') {
    throw new BadRequestException('Invalid date of birth');
  }

  const trimmed = dateString.trim();

  // Handle DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const date = new Date(Date.UTC(year, month, day));

    // Verify calendar validity (e.g., reject Feb 31 rolling over to March)
    if (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month &&
      date.getUTCDate() === day
    ) {
      return date;
    }
    throw new BadRequestException('Invalid date of birth');
  }

  // Handle ISO YYYY-MM-DD
  const date = new Date(trimmed);
  if (isNaN(date.getTime())) {
    throw new BadRequestException('Invalid date of birth');
  }

  return date;
};
