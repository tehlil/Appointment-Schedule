export interface TimeSlot {
  startTime: Date;
  endTime: Date;
}

export interface AvailabilityRuleData {
  dayOfWeek: number; // 0 to 6
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  isBlocked: boolean;
  reason?: string | null;
}

export interface BlockedPeriod {
  startTime: Date;
  endTime: Date;
  reason?: string;
}

export interface AppointmentPeriod {
  startTime: Date;
  endTime: Date;
}

export class SlotGenerationService {
  /**
   * Generates available appointment slots on a given date for a doctor.
   *
   * @param date The target date to check availability.
   * @param rules Availability rules for the doctor (operating hours, lunch breaks).
   * @param existingAppointments Already scheduled appointments for this doctor on this day.
   * @param blockedPeriods Doctor leaves or specific day-level blocked ranges.
   * @param slotDurationMinutes Length of the appointment in minutes.
   */
  public static generateSlots(
    date: Date,
    rules: AvailabilityRuleData[],
    existingAppointments: AppointmentPeriod[],
    blockedPeriods: BlockedPeriod[],
    slotDurationMinutes: number = 30
  ): TimeSlot[] {
    const dayOfWeek = date.getDay(); // 0-6

    // 1. Filter rules for this day of the week
    const dayRules = rules.filter(r => r.dayOfWeek === dayOfWeek);
    if (dayRules.length === 0) {
      return [];
    }

    // Active (working hours) rules vs Blocked (lunch breaks, recurring blocks) rules
    const workingRules = dayRules.filter(r => !r.isBlocked);
    const breakRules = dayRules.filter(r => r.isBlocked);

    const availableSlots: TimeSlot[] = [];

    // Helper to construct Date objects on the target date using "HH:MM" time strings
    const createDateWithTime = (timeStr: string): Date => {
      const [hours, minutes] = timeStr.split(":").map(Number);
      const slotDate = new Date(date.getTime());
      slotDate.setHours(hours, minutes, 0, 0);
      return slotDate;
    };

    // 2. Iterate through each working hour block (e.g., 09:00 - 17:00)
    for (const workingRule of workingRules) {
      const workStart = createDateWithTime(workingRule.startTime);
      const workEnd = createDateWithTime(workingRule.endTime);

      let currentSlotStart = new Date(workStart.getTime());

      // Generate slots incrementally based on slotDurationMinutes
      while (true) {
        const currentSlotEnd = new Date(currentSlotStart.getTime() + slotDurationMinutes * 60 * 1000);

        // If the slot goes beyond the working hours block, stop generating in this block
        if (currentSlotEnd.getTime() > workEnd.getTime()) {
          break;
        }

        const potentialSlot: TimeSlot = {
          startTime: new Date(currentSlotStart.getTime()),
          endTime: new Date(currentSlotEnd.getTime())
        };

        // Validate if this slot is free from conflicts
        const isConflictFree = 
          !this.overlapsWithRules(potentialSlot, breakRules, createDateWithTime) &&
          !this.overlapsWithAppointments(potentialSlot, existingAppointments) &&
          !this.overlapsWithBlockedPeriods(potentialSlot, blockedPeriods);

        if (isConflictFree) {
          availableSlots.push(potentialSlot);
        }

        // Slide the slot window by the duration or slot interval (can also step by smaller increments if overlapping slots are allowed, but usually step = duration)
        currentSlotStart = new Date(currentSlotEnd.getTime());
      }
    }

    return availableSlots;
  }

  /**
   * Checks if a slot overlaps with any break/blocked rules (e.g. Lunch).
   */
  private static overlapsWithRules(
    slot: TimeSlot,
    breakRules: AvailabilityRuleData[],
    timeConverter: (timeStr: string) => Date
  ): boolean {
    for (const rule of breakRules) {
      const breakStart = timeConverter(rule.startTime);
      const breakEnd = timeConverter(rule.endTime);

      if (this.areIntervalsOverlapping(slot.startTime, slot.endTime, breakStart, breakEnd)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks if a slot overlaps with existing appointments.
   */
  private static overlapsWithAppointments(
    slot: TimeSlot,
    appointments: AppointmentPeriod[]
  ): boolean {
    for (const appointment of appointments) {
      if (this.areIntervalsOverlapping(slot.startTime, slot.endTime, appointment.startTime, appointment.endTime)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Checks if a slot overlaps with custom blocked periods (e.g. leave time).
   */
  private static overlapsWithBlockedPeriods(
    slot: TimeSlot,
    blockedPeriods: BlockedPeriod[]
  ): boolean {
    for (const block of blockedPeriods) {
      if (this.areIntervalsOverlapping(slot.startTime, slot.endTime, block.startTime, block.endTime)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Standard interval overlap checks.
   * Two time blocks [A_start, A_end] and [B_start, B_end] overlap if A_start < B_end and B_start < A_end.
   */
  private static areIntervalsOverlapping(
    startA: Date,
    endA: Date,
    startB: Date,
    endB: Date
  ): boolean {
    return startA.getTime() < endB.getTime() && startB.getTime() < endA.getTime();
  }
}
