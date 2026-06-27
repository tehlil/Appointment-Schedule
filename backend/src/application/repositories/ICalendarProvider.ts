export interface CalendarEventDto {
  title: string;
  description?: string;
  startTime: Date;
  endTime: Date;
  location?: string;
  attendeeEmail: string;
  patientName: string;
}

export interface ICalendarProvider {
  /**
   * Creates an event in the external calendar (Google/Outlook).
   * Returns the external event ID.
   */
  createEvent(
    hospitalId: string,
    doctorId: string,
    eventDetails: CalendarEventDto
  ): Promise<string>;

  /**
   * Updates an existing event in the external calendar.
   */
  updateEvent(
    hospitalId: string,
    externalEventId: string,
    eventDetails: CalendarEventDto
  ): Promise<void>;

  /**
   * Deletes an event from the external calendar.
   */
  deleteEvent(
    hospitalId: string,
    externalEventId: string
  ): Promise<void>;
}
