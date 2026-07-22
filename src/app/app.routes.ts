import { Routes } from "@angular/router";
import { TicketDetailPageComponent } from "../pages/ticket-detail-page.component";
import { TicketListPageComponent } from "../pages/ticket-list-page.component";

export const routes: Routes = [
  { path: "", component: TicketListPageComponent },
  { path: "tickets/:id", component: TicketDetailPageComponent },
  { path: "**", redirectTo: "" },
];
