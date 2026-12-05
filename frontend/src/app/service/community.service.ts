import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { url, cloudinaryCloudName, cloudinaryPreset } from '../config';

// The "forums": every post belongs to one of these topics
export const COMMUNITY_CATEGORIES = [
  { key: 'routes', label: 'Routes' },
  { key: 'destinations', label: 'Destinations' },
  { key: 'travel-advice', label: 'Travel Advice' },
  { key: 'general', label: 'General' },
];

@Injectable({
  providedIn: 'root'
})
export class CommunityService {
  private api: string = url + 'api/community';

  constructor(private http: HttpClient) {}

  /* ---------- who is signed in? (the navbar saves the user in sessionStorage) ---------- */

  get user(): any {
    try {
      const raw = sessionStorage.getItem('Loggedinuser');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  get isLoggedIn(): boolean { return !!(this.user && this.user.token); }
  get isVerified(): boolean { return !!(this.user && this.user.isVerified); }
  get isAdmin(): boolean { return !!(this.user && this.user.role === 'admin'); }

  /** Why the user cannot like/report yet (not signed in), or '' if they can. */
  get loginReason(): string {
    if (!this.user) return 'Please sign in with Google (button at the top right) first.';
    if (!this.user.token) return 'Please sign out and sign in again once to activate community features.';
    return '';
  }

  /** Why the user cannot post/comment yet (not signed in or not verified), or '' if they can. */
  get cannotPostReason(): string {
    if (this.loginReason) return this.loginReason;
    if (!this.user.isVerified) return 'Only verified users can post. Please sign in with a Google account whose email is verified.';
    return '';
  }

  errorText(e: any): string {
    if (e && e.status === 0) return 'err.network';
    return (e && e.error && e.error.message) || 'Something went wrong. Please try again.';
  }

  private options() {
    const token = this.user && this.user.token ? this.user.token : '';
    return { headers: new HttpHeaders({ Authorization: 'Bearer ' + token }) };
  }

  /* ---------- reading ---------- */

  getPosts(category: string, page: number = 1): Observable<any[]> {
    let address = `${this.api}/posts?page=${page}`;
    if (category && category !== 'all') address += `&category=${category}`;
    return this.http.get<any[]>(address);
  }
  getTrending(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/posts/trending`);
  }
  getPost(id: string): Observable<any> {
    return this.http.get<any>(`${this.api}/posts/${id}`);
  }
  getUserActivity(id: string): Observable<any> {
    return this.http.get<any>(`${this.api}/user/${id}`);
  }

  /* ---------- writing ---------- */

  createPost(post: any): Observable<any> {
    return this.http.post<any>(`${this.api}/posts`, post, this.options());
  }
  like(id: string): Observable<any> {
    return this.http.post<any>(`${this.api}/posts/${id}/like`, {}, this.options());
  }
  comment(id: string, text: string): Observable<any> {
    return this.http.post<any>(`${this.api}/posts/${id}/comments`, { text }, this.options());
  }
  report(id: string, reason: string): Observable<any> {
    return this.http.post<any>(`${this.api}/posts/${id}/report`, { reason }, this.options());
  }
  deletePost(id: string): Observable<any> {
    return this.http.delete<any>(`${this.api}/posts/${id}`, this.options());
  }

  /* ---------- moderators ---------- */

  getReported(): Observable<any[]> {
    return this.http.get<any[]>(`${this.api}/posts/admin/reported`, this.options());
  }
  restore(id: string): Observable<any> {
    return this.http.patch<any>(`${this.api}/posts/${id}/restore`, {}, this.options());
  }
  hide(id: string): Observable<any> {
    return this.http.patch<any>(`${this.api}/posts/${id}/hide`, {}, this.options());
  }

  /* ---------- photos (Cloudinary) ---------- */

  get photoUploadReady(): boolean {
    return !cloudinaryCloudName.startsWith('YOUR_') && !cloudinaryPreset.startsWith('YOUR_');
  }
  uploadPhoto(file: File): Observable<any> {
    const form = new FormData();
    form.append('file', file);
    form.append('upload_preset', cloudinaryPreset);
    return this.http.post<any>(`https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`, form);
  }
}
