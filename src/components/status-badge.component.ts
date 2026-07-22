import { Component, Input } from "@angular/core";

@Component({
  selector: "app-status-badge",
  standalone: true,
  template: `<span class="badge" [class]="statusClass">{{ status }}</span>`,
  styles: [
    `
      .badge {
        display: inline-block;
        padding: 0.2rem 0.5rem;
        border-radius: 4px;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: capitalize;
      }

      .open {
        background: #dbeafe;
        color: #1d4ed8;
      }

      .in-progress {
        background: #fef3c7;
        color: #b45309;
      }

      .resolved {
        background: #d1fae5;
        color: #047857;
      }

      .closed {
        background: #e5e7eb;
        color: #374151;
      }

      .cancelled {
        background: #fee2e2;
        color: #b91c1c;
      }

      .default {
        background: #f3f4f6;
        color: #4b5563;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status!: string;

  get statusClass(): string {
    switch (this.status) {
      case "Open":
        return "open";
      case "In Progress":
        return "in-progress";
      case "Resolved":
        return "resolved";
      case "Closed":
        return "closed";
      case "Cancelled":
        return "cancelled";
      default:
        return "default";
    }
  }
}
