import { HttpErrorResponse } from "@angular/common/http";
import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { Subject, of } from "rxjs";
import { catchError, switchMap } from "rxjs/operators";
import { TicketsService } from "../api/tickets.service";
import { UsersService } from "../api/users.service";
import { TicketCardComponent } from "../components/ticket-card.component";
import { Ticket, TicketPriority, TicketStatus } from "../models/ticket.model";
import { User } from "../models/user.model";

const PRIORITY_OPTIONS: TicketPriority[] = ["Low", "Medium", "High", "Urgent"];

const STATUS_OPTIONS: Array<{ label: string; value: TicketStatus | "" }> = [
  { label: "All statuses", value: "" },
  { label: "Open", value: "Open" },
  { label: "In Progress", value: "In Progress" },
  { label: "Resolved", value: "Resolved" },
  { label: "Closed", value: "Closed" },
  { label: "Cancelled", value: "Cancelled" },
];

@Component({
  selector: "app-ticket-list-page",
  standalone: true,
  imports: [FormsModule, TicketCardComponent],
  template: `
    <section class="ticket-list-page">
      <header>
        <h1>Support Tickets</h1>
      </header>

      <section class="create-panel">
        <h2>Create ticket</h2>
        <form class="create-form" (ngSubmit)="createTicket()">
          <label>
            <span>Title</span>
            <input type="text" [(ngModel)]="newTitle" name="newTitle" required />
          </label>
          <label>
            <span>Description</span>
            <textarea
              [(ngModel)]="newDescription"
              name="newDescription"
              rows="3"
              required
            ></textarea>
          </label>
          <label>
            <span>Priority</span>
            <select [(ngModel)]="newPriority" name="newPriority">
              @for (option of priorityOptions; track option) {
                <option [value]="option">{{ option }}</option>
              }
            </select>
          </label>
          <label>
            <span>Assigned to</span>
            <select [(ngModel)]="newAssignedTo" name="newAssignedTo">
              <option value="">Unassigned</option>
              @for (user of users; track user.id) {
                <option [value]="user.id">{{ user.name }} ({{ user.email }})</option>
              }
            </select>
          </label>
          @if (createError) {
            <p class="error">{{ createError }}</p>
          }
          <button type="submit" [disabled]="creating">
            {{ creating ? "Creating..." : "Create ticket" }}
          </button>
        </form>
      </section>

      <div class="filters">
        <label class="filter">
          <span>Search</span>
          <input
            type="search"
            [(ngModel)]="search"
            (ngModelChange)="onFiltersChange()"
            placeholder="Search by title or description"
          />
        </label>

        <label class="filter">
          <span>Status</span>
          <select [(ngModel)]="status" (ngModelChange)="onFiltersChange()">
            @for (option of statusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
      </div>

      @if (errorMessage) {
        <p class="error">{{ errorMessage }}</p>
      }

      @if (loading) {
        <p class="muted">Loading tickets...</p>
      } @else if (!errorMessage && tickets.length === 0) {
        <p class="muted">No tickets found</p>
      } @else {
        <div class="ticket-grid">
          @for (ticket of tickets; track ticket.id) {
            <app-ticket-card [ticket]="ticket" />
          }
        </div>
      }
    </section>
  `,
  styles: [
    `
      .ticket-list-page {
        max-width: 960px;
        margin: 0 auto;
        padding: 2rem 1rem;
      }

      h1 {
        margin: 0 0 1.5rem;
        font-size: 1.5rem;
      }

      .create-panel {
        margin-bottom: 2rem;
        padding-bottom: 1.5rem;
        border-bottom: 1px solid #e5e7eb;
      }

      .create-panel h2 {
        margin: 0 0 1rem;
        font-size: 1.125rem;
      }

      .create-form {
        display: grid;
        gap: 1rem;
      }

      .create-form label {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        font-size: 0.875rem;
        color: #374151;
      }

      .create-form button {
        justify-self: start;
        padding: 0.5rem 1rem;
        border: none;
        border-radius: 6px;
        background: #2563eb;
        color: #fff;
        font: inherit;
        cursor: pointer;
      }

      .create-form button:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .filters {
        display: grid;
        grid-template-columns: 1fr 220px;
        gap: 1rem;
        margin-bottom: 1.5rem;
      }

      .filter {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        font-size: 0.875rem;
        color: #374151;
      }

      input,
      select {
        padding: 0.5rem 0.75rem;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font: inherit;
      }

      .ticket-grid {
        display: grid;
        gap: 1rem;
      }

      .error {
        color: #b91c1c;
        margin: 0 0 1rem;
      }

      .muted {
        color: #6b7280;
      }

      @media (max-width: 640px) {
        .filters {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class TicketListPageComponent implements OnInit {
  private readonly ticketsService = inject(TicketsService);
  private readonly usersService = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loadTickets$ = new Subject<void>();

  readonly statusOptions = STATUS_OPTIONS;
  readonly priorityOptions = PRIORITY_OPTIONS;

  tickets: Ticket[] = [];
  users: User[] = [];
  search = "";
  status: TicketStatus | "" = "";
  newTitle = "";
  newDescription = "";
  newPriority: TicketPriority = "Medium";
  newAssignedTo = "";
  loading = false;
  creating = false;
  errorMessage = "";
  createError = "";

  ngOnInit(): void {
    this.usersService
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (users) => {
          this.users = users;
        },
        error: () => {
          this.users = [];
        },
      });

    this.loadTickets$
      .pipe(
        switchMap(() => {
          this.loading = true;
          this.errorMessage = "";

          return this.ticketsService
            .list({
              search: this.search.trim() || undefined,
              status: this.status || undefined,
            })
            .pipe(
              catchError(() => {
                this.errorMessage =
                  "Failed to load tickets. Please try again.";
                return of([] as Ticket[]);
              })
            );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((tickets) => {
        this.tickets = tickets;
        this.loading = false;
      });

    this.loadTickets();
  }

  onFiltersChange(): void {
    this.loadTickets();
  }

  createTicket(): void {
    const title = this.newTitle.trim();
    const description = this.newDescription.trim();
    if (!title || !description) {
      return;
    }

    this.creating = true;
    this.createError = "";

    this.ticketsService
      .create({
        title,
        description,
        priority: this.newPriority,
        ...(this.newAssignedTo ? { assignedTo: this.newAssignedTo } : {}),
      })
      .subscribe({
        next: () => {
          this.newTitle = "";
          this.newDescription = "";
          this.newPriority = "Medium";
          this.newAssignedTo = "";
          this.creating = false;
          this.loadTickets();
        },
        error: (err: HttpErrorResponse) => {
          this.creating = false;
          this.createError = this.getApiErrorMessage(
            err,
            "Failed to create ticket. Please try again."
          );
        },
      });
  }

  private getApiErrorMessage(
    err: HttpErrorResponse,
    fallback: string
  ): string {
    const apiError = err.error?.error;
    if (apiError?.message) {
      return apiError.message;
    }
    return fallback;
  }

  private loadTickets(): void {
    this.loadTickets$.next();
  }
}
