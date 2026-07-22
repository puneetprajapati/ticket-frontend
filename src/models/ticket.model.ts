export type TicketPriority = "Low" | "Medium" | "High" | "Urgent";

export type TicketStatus =
  | "Open"
  | "In Progress"
  | "Resolved"
  | "Closed"
  | "Cancelled";

export interface Ticket {
  id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo?: string | null;
  assigneeName?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  priority: TicketPriority;
  status?: TicketStatus;
  assignedTo?: string;
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  priority?: TicketPriority;
  assignedTo?: string | null;
  status?: TicketStatus;
}
