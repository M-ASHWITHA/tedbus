import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { url } from '../config';

export interface Place { name: string; lat: number; lng: number; }
export interface RouteSegment { from: number; to: number; level: 'low' | 'moderate' | 'heavy'; }
export interface RouteIncident { type: string; delayMinutes: number; lat: number | null; lng: number | null; }
export interface PlannedRoute {
  id: string;
  distanceKm: number;
  baseMinutes: number;
  trafficMinutes: number;
  delayMinutes: number;
  congestion: 'low' | 'moderate' | 'heavy';
  geometry: [number, number][];
  segments: RouteSegment[];
  incidents: RouteIncident[];
}
export interface PlanResult {
  provider: string;
  trafficSource: 'live' | 'estimated';
  routes: PlannedRoute[];
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class RoutePlannerService {
  private api: string = url + 'api/route-planner';

  constructor(private http: HttpClient) {}

  get isLoggedIn(): boolean { return !!this.token; }

  private get token(): string {
    try {
      const raw = sessionStorage.getItem('Loggedinuser');
      return raw ? (JSON.parse(raw).token || '') : '';
    } catch {
      return '';
    }
  }
  private options() {
    return { headers: new HttpHeaders({ Authorization: 'Bearer ' + this.token }) };
  }

  info(): Observable<{ liveTraffic: boolean; maxPoints: number }> {
    return this.http.get<any>(`${this.api}/info`);
  }
  search(q: string): Observable<Place[]> {
    return this.http.get<Place[]>(`${this.api}/geocode`, { params: { q } });
  }
  plan(points: Place[], departAt?: string): Observable<PlanResult> {
    return this.http.post<PlanResult>(`${this.api}/plan`, { points, departAt: departAt || undefined });
  }
  saved(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/saved`, this.options());
  }
  save(name: string, points: Place[]): Observable<any> {
    return this.http.post<any>(`${this.api}/saved`, { name, points }, this.options());
  }
  remove(id: string): Observable<any> {
    return this.http.delete<any>(`${this.api}/saved/${id}`, this.options());
  }
}
