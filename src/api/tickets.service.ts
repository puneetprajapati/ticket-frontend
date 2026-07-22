import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, map } from "rxjs";
import { Comment } from "../models/comment.model";
import {
  CreateTicketRequest,
  Ticket,
  UpdateTicketRequest,
} from "../models/ticket.model";

interface AssigneeApiResponse {
  _id: string;
  name: string;
  email?: string;
}

interface TicketApiResponse {
  _id: string;
  title: string;
  description: string;
  priority: Ticket["priority"];
  status: Ticket["status"];
  assignedTo?: string | AssigneeApiResponse | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface CommentApiResponse {
  _id: string;
  ticketId: string;
  message: string;
  createdBy: string;
  createdAt: string;
}

interface TicketDetailApiResponse extends TicketApiResponse {
  comments: CommentApiResponse[];
}

export interface TicketListParams {
  status?: string;
  search?: string;
  priority?: string;
  assignee?: string;
}

@Injectable({ providedIn: "root" })
export class TicketsService {
  private readonly baseUrl = "/api/tickets";

  constructor(private readonly http: HttpClient) {}

  list(params?: TicketListParams): Observable<Ticket[]> {
    return this.http
      .get<TicketApiResponse[]>(this.baseUrl, { params: this.toHttpParams(params) })
      .pipe(map((tickets) => tickets.map((ticket) => this.mapTicket(ticket))));
  }

  getOne(id: string): Observable<Ticket & { comments: Comment[] }> {
    return this.http.get<TicketDetailApiResponse>(`${this.baseUrl}/${id}`).pipe(
      map((ticket) => ({
        ...this.mapTicket(ticket),
        comments: (ticket.comments ?? []).map((comment) =>
          this.mapComment(comment)
        ),
      }))
    );
  }

  create(ticket: CreateTicketRequest): Observable<Ticket> {
    return this.http
      .post<TicketApiResponse>(this.baseUrl, ticket)
      .pipe(map((created) => this.mapTicket(created)));
  }

  update(id: string, data: UpdateTicketRequest): Observable<Ticket> {
    return this.http
      .put<TicketApiResponse>(`${this.baseUrl}/${id}`, data)
      .pipe(map((updated) => this.mapTicket(updated)));
  }

  addComment(ticketId: string, message: string): Observable<Comment> {
    return this.http
      .post<CommentApiResponse>(`${this.baseUrl}/${ticketId}/comments`, {
        message,
      })
      .pipe(map((comment) => this.mapComment(comment)));
  }

  private toHttpParams(params?: TicketListParams): HttpParams | undefined {
    if (!params) {
      return undefined;
    }

    let httpParams = new HttpParams();

    if (params.status) {
      httpParams = httpParams.set("status", params.status);
    }
    if (params.search) {
      httpParams = httpParams.set("search", params.search);
    }
    if (params.priority) {
      httpParams = httpParams.set("priority", params.priority);
    }
    if (params.assignee) {
      httpParams = httpParams.set("assignee", params.assignee);
    }

    return httpParams;
  }

  private mapTicket(ticket: TicketApiResponse): Ticket {
    const assignee = this.parseAssignee(ticket.assignedTo);

    return {
      id: ticket._id,
      title: ticket.title,
      description: ticket.description,
      priority: ticket.priority,
      status: ticket.status,
      assignedTo: assignee.id,
      assigneeName: assignee.name,
      createdBy: ticket.createdBy,
      createdAt: ticket.createdAt,
      updatedAt: ticket.updatedAt,
    };
  }

  private parseAssignee(
    assignedTo?: string | AssigneeApiResponse | null
  ): { id: string | null; name: string | null } {
    if (!assignedTo) {
      return { id: null, name: null };
    }

    if (typeof assignedTo === "string") {
      return { id: assignedTo, name: null };
    }

    return {
      id: assignedTo._id,
      name: assignedTo.name,
    };
  }

  private mapComment(comment: CommentApiResponse): Comment {
    return {
      id: comment._id,
      ticketId: comment.ticketId,
      message: comment.message,
      createdBy: comment.createdBy,
      createdAt: comment.createdAt,
    };
  }
}
