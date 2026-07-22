import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, map } from "rxjs";
import { User } from "../models/user.model";

interface UserApiResponse {
  _id: string;
  name: string;
  email: string;
  role: User["role"];
  createdAt: string;
  updatedAt: string;
}

@Injectable({ providedIn: "root" })
export class UsersService {
  private readonly baseUrl = "/api/users";

  constructor(private readonly http: HttpClient) {}

  list(): Observable<User[]> {
    return this.http
      .get<UserApiResponse[]>(this.baseUrl)
      .pipe(map((users) => users.map((user) => this.mapUser(user))));
  }

  private mapUser(user: UserApiResponse): User {
    return {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
