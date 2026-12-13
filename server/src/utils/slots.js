export const READING_SLOTS = [
  { value: 'morning', label: 'Morning (fasting)' },
  { value: 'after_breakfast', label: 'After breakfast' },
  { value: 'after_lunch', label: 'After lunch' },
  { value: 'after_dinner', label: 'After dinner' },
];

export const SLOT_VALUES = READING_SLOTS.map((slot) => slot.value);

export const SLOT_LABELS = Object.fromEntries(
  READING_SLOTS.map((slot) => [slot.value, slot.label])
);

/**
 * Build the duplicate-slot message with the natural article used in the brief.
 */
export function duplicateSlotMessage(slot) {
  if (slot === 'morning') {
    return 'You already have a Morning (fasting) reading for this date.';
  }

  return `You already have an ${SLOT_LABELS[slot]} reading for this date.`;
}
