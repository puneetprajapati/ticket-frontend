import { Component, Input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { Ticket } from "../models/ticket.model";
import { StatusBadgeComponent } from "./status-badge.component";

@Component({
  selector: "app-ticket-card",
  standalone: true,
  imports: [StatusBadgeComponent, RouterLink],
  template: `
    <article class="ticket-card">
      <a [routerLink]="['/tickets', ticket.id]" class="title">{{ ticket.title }}</a>
      <div class="meta">
        <app-status-badge [status]="ticket.status" />
        <span class="priority">{{ ticket.priority }}</span>
        <span class="assignee">
          @if (ticket.assigneeName) {
            Assigned to {{ ticket.assigneeName }}
          } @else {
            Unassigned
          }
        </span>
      </div>
    </article>
  `,
  styles: [
    `
      .ticket-card {
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 1rem;
        background: #fff;
      }

      .title {
        display: block;
        font-size: 1rem;
        font-weight: 600;
        color: #111827;
        text-decoration: none;
        margin-bottom: 0.75rem;
      }

      .title:hover {
        color: #2563eb;
      }

      .meta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.75rem;
      }

      .priority,
      .assignee {
        font-size: 0.875rem;
        color: #6b7280;
      }

      .assignee {
        margin-left: auto;
      }
    `,
  ],
})
export class TicketCardComponent {
  @Input({ required: true }) ticket!: Ticket;
}
