import { DatePipe } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { Component, DestroyRef, OnInit, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Subject, merge, of } from "rxjs";
import { catchError, filter, map, switchMap, tap } from "rxjs/operators";
import { TicketsService } from "../api/tickets.service";
import { UsersService } from "../api/users.service";
import { StatusBadgeComponent } from "../components/status-badge.component";
import { Comment } from "../models/comment.model";
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  UpdateTicketRequest,
} from "../models/ticket.model";
import { User } from "../models/user.model";

const PRIORITY_OPTIONS: TicketPriority[] = ["Low", "Medium", "High", "Urgent"];

const STATUS_OPTIONS: TicketStatus[] = [
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
  "Cancelled",
];

@Component({
  selector: "app-ticket-detail-page",
  standalone: true,
  imports: [FormsModule, RouterLink, StatusBadgeComponent, DatePipe],
  template: `
    <section class="ticket-detail-page">
      <a routerLink="/" class="back-link">← Back to tickets</a>

      @if (loading) {
        <p class="muted">Loading ticket...</p>
      } @else if (loadError) {
        <p class="error">{{ loadError }}</p>
      } @else if (ticket) {
        <header class="page-header">
          <div>
            <h1>{{ ticket.title }}</h1>
            <div class="meta">
              <app-status-badge [status]="ticket.status" />
              <span class="priority">{{ ticket.priority }} priority</span>
            </div>
          </div>
        </header>

        <section class="panel">
          <h2>Edit ticket</h2>

          <form class="edit-form" (ngSubmit)="save()">
            <label>
              <span>Title</span>
              <input type="text" [(ngModel)]="title" name="title" required />
            </label>

            <label>
              <span>Description</span>
              <textarea
                [(ngModel)]="description"
                name="description"
                rows="4"
                required
              ></textarea>
            </label>

            <div class="row">
              <label>
                <span>Priority</span>
                <select [(ngModel)]="priority" name="priority">
                  @for (option of priorityOptions; track option) {
                    <option [value]="option">{{ option }}</option>
                  }
                </select>
              </label>

              <label>
                <span>Status</span>
                <select [(ngModel)]="status" name="status">
                  @for (option of statusOptions; track option) {
                    <option [value]="option">{{ option }}</option>
                  }
                </select>
              </label>
            </div>

            <label>
              <span>Assigned to</span>
              <select [(ngModel)]="assignedTo" name="assignedTo">
                <option value="">Unassigned</option>
                @for (user of users; track user.id) {
                  <option [value]="user.id">{{ user.name }} ({{ user.email }})</option>
                }
              </select>
            </label>

            @if (saveError) {
              <p class="error">{{ saveError }}</p>
            }

            <button type="submit" [disabled]="saving">
              {{ saving ? "Saving..." : "Save changes" }}
            </button>
          </form>
        </section>

        <section class="panel">
          <h2>Comments</h2>

          @if (ticket.comments.length === 0) {
            <p class="muted">No comments yet.</p>
          } @else {
            <ul class="comment-list">
              @for (comment of ticket.comments; track comment.id) {
                <li>
                  <p class="comment-message">{{ comment.message }}</p>
                  <p class="comment-meta">
                    {{ comment.createdAt | date: "medium" }}
                  </p>
                </li>
              }
            </ul>
          }

          <form class="comment-form" (ngSubmit)="submitComment()">
            <label>
              <span>Add comment</span>
              <textarea
                [(ngModel)]="newComment"
                name="newComment"
                rows="3"
                placeholder="Write a comment..."
                required
              ></textarea>
            </label>

            @if (commentError) {
              <p class="error">{{ commentError }}</p>
            }

            <button type="submit" [disabled]="addingComment || !newComment.trim()">
              {{ addingComment ? "Adding..." : "Add comment" }}
            </button>
          </form>
        </section>
      }
    </section>
  `,
  styles: [
    `
      .ticket-detail-page {
        max-width: 720px;
        margin: 0 auto;
        padding: 2rem 1rem;
      }

      .back-link {
        display: inline-block;
        margin-bottom: 1.5rem;
        color: #2563eb;
        text-decoration: none;
      }

      .back-link:hover {
        text-decoration: underline;
      }

      .page-header h1 {
        margin: 0 0 0.75rem;
        font-size: 1.75rem;
      }

      .meta {
        display: flex;
        align-items: center;
        gap: 0.75rem;
      }

      .priority {
        color: #6b7280;
        font-size: 0.875rem;
      }

      .panel {
        margin-top: 2rem;
        padding-top: 1.5rem;
        border-top: 1px solid #e5e7eb;
      }

      .panel h2 {
        margin: 0 0 1rem;
        font-size: 1.125rem;
      }

      .edit-form,
      .comment-form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }

      label {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        font-size: 0.875rem;
        color: #374151;
      }

      .row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1rem;
      }

      input,
      select,
      textarea {
        padding: 0.5rem 0.75rem;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        font: inherit;
      }

      button {
        align-self: flex-start;
        padding: 0.5rem 1rem;
        border: none;
        border-radius: 6px;
        background: #2563eb;
        color: #fff;
        font: inherit;
        cursor: pointer;
      }

      button:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      .comment-list {
        list-style: none;
        margin: 0 0 1.5rem;
        padding: 0;
      }

      .comment-list li {
        padding: 0.75rem 0;
        border-bottom: 1px solid #f3f4f6;
      }

      .comment-message {
        margin: 0 0 0.35rem;
        color: #111827;
      }

      .comment-meta {
        margin: 0;
        font-size: 0.75rem;
        color: #9ca3af;
      }

      .error {
        color: #b91c1c;
        margin: 0;
      }

      .muted {
        color: #6b7280;
      }

      @media (max-width: 640px) {
        .row {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class TicketDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly ticketsService = inject(TicketsService);
  private readonly usersService = inject(UsersService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<string>();

  readonly priorityOptions = PRIORITY_OPTIONS;
  readonly statusOptions = STATUS_OPTIONS;

  ticketId = "";
  ticket: (Ticket & { comments: Comment[] }) | null = null;
  users: User[] = [];

  title = "";
  description = "";
  priority: TicketPriority = "Medium";
  status: TicketStatus = "Open";
  assignedTo = "";
  newComment = "";

  loading = false;
  saving = false;
  addingComment = false;
  loadError = "";
  saveError = "";
  commentError = "";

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

    const routeId$ = this.route.paramMap.pipe(
      map((params) => params.get("id")),
      tap((id) => {
        if (!id) {
          this.loading = false;
          this.ticket = null;
          this.loadError = "Ticket not found.";
        }
      }),
      filter((id): id is string => !!id)
    );

    merge(routeId$, this.reload$)
      .pipe(
        switchMap((id) => {
          this.ticketId = id;
          this.loading = true;
          this.loadError = "";

          return this.ticketsService.getOne(id).pipe(
            catchError(() => {
              this.loadError = "Failed to load ticket. Please try again.";
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((ticket) => {
        this.loading = false;

        if (ticket) {
          this.ticket = ticket;
          this.populateForm(ticket);
          return;
        }

        if (this.loadError) {
          this.ticket = null;
        }
      });
  }

  save(): void {
    if (!this.ticketId) {
      return;
    }

    this.saving = true;
    this.saveError = "";

    const data: UpdateTicketRequest = {
      title: this.title.trim(),
      description: this.description.trim(),
      priority: this.priority,
      status: this.status,
      assignedTo: this.assignedTo.trim() ? this.assignedTo.trim() : null,
    };

    this.ticketsService.update(this.ticketId, data).subscribe({
      next: () => {
        this.saving = false;
        this.loadTicket();
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        this.saveError = this.getApiErrorMessage(
          err,
          "Failed to update ticket. Please try again."
        );
      },
    });
  }

  submitComment(): void {
    const message = this.newComment.trim();
    if (!this.ticketId || !message) {
      return;
    }

    this.addingComment = true;
    this.commentError = "";

    this.ticketsService.addComment(this.ticketId, message).subscribe({
      next: () => {
        this.newComment = "";
        this.addingComment = false;
        this.loadTicket();
      },
      error: (err: HttpErrorResponse) => {
        this.addingComment = false;
        this.commentError = this.getApiErrorMessage(
          err,
          "Failed to add comment. Please try again."
        );
      },
    });
  }

  private loadTicket(): void {
    if (!this.ticketId) {
      return;
    }

    this.reload$.next(this.ticketId);
  }

  private populateForm(ticket: Ticket): void {
    this.title = ticket.title;
    this.description = ticket.description;
    this.priority = ticket.priority;
    this.status = ticket.status;
    this.assignedTo = ticket.assignedTo ?? "";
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
}
