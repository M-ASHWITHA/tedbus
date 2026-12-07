import { Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RoutePlannerService, Place, PlannedRoute, PlanResult } from '../../service/route-planner.service';
import { I18nService, tr } from '../../i18n/i18n.service';

declare const L: any; // Leaflet map library, loaded from index.html

interface Stop { text: string; place: Place | null; suggestions: Place[]; open: boolean; loading: boolean; }

const LEVEL_COLOR: { [k: string]: string } = { low: '#16a34a', moderate: '#f59e0b', heavy: '#dc2626' };
const REFRESH_MS = 60 * 1000;
const START_CENTER: [number, number] = [20.5937, 78.9629]; // India

@Component({
  selector: 'app-route-planner',
  template: `
<div class="max-w-7xl mx-auto p-3 sm:p-4">
  <h1 class="text-xl sm:text-2xl font-semibold text-gray-800">{{ 'Route Planner' | t }}</h1>
  <p class="text-sm text-gray-500 mb-3">{{ 'Choose a start, a destination and any stops. Compare routes by time, distance and traffic.' | t }}</p>

  <div class="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-4">
    <!-- left: inputs and results -->
    <div class="min-w-0">
      <div class="bg-white border rounded-lg p-3 shadow-sm">
        <div *ngFor="let s of stops; let i = index" class="relative mb-2">
          <div class="flex items-center gap-1">
            <span class="w-6 h-6 shrink-0 rounded-full text-white text-xs flex items-center justify-center"
                  [style.background]="i === 0 ? '#16a34a' : (i === stops.length - 1 ? '#d84e55' : '#2563eb')">{{ letter(i) }}</span>
            <input class="flex-1 min-w-0 border rounded px-2 py-1.5 text-sm"
                   [placeholder]="placeholderFor(i) | t" [attr.aria-label]="placeholderFor(i) | t"
                   [(ngModel)]="s.text" (input)="onType(i)" (focus)="s.open = true" (blur)="closeLater(s)"
                   (keydown.enter)="onEnter(i)" autocomplete="off">
            <button type="button" class="px-1.5 py-1 text-gray-500 hover:text-[#d84e55]" (click)="pickOnMap(i)"
                    [title]="'Pick on map' | t" [attr.aria-label]="'Pick on map' | t">📍</button>
            <button type="button" *ngIf="i === 0" class="px-1.5 py-1 text-gray-500 hover:text-[#d84e55]" (click)="useMyLocation()"
                    [title]="'Use my location' | t" [attr.aria-label]="'Use my location' | t">🎯</button>
            <ng-container *ngIf="i > 0 && i < stops.length - 1">
              <button type="button" class="px-1 text-gray-500 hover:text-gray-800" (click)="move(i, -1)" [disabled]="i === 1" [title]="'Move up' | t">▲</button>
              <button type="button" class="px-1 text-gray-500 hover:text-gray-800" (click)="move(i, 1)" [disabled]="i === stops.length - 2" [title]="'Move down' | t">▼</button>
              <button type="button" class="px-1 text-gray-500 hover:text-red-600" (click)="removeStop(i)" [title]="'Remove stop' | t" [attr.aria-label]="'Remove stop' | t">✕</button>
            </ng-container>
          </div>
          <ul *ngIf="s.open && (s.loading || s.suggestions.length || (s.text.length > 1 && searched[i]))"
              class="absolute left-7 right-0 z-[1000] bg-white border rounded shadow max-h-56 overflow-auto text-sm">
            <li *ngIf="s.loading" class="px-3 py-2 text-gray-500">{{ 'Searching...' | t }}</li>
            <li *ngIf="!s.loading && !s.suggestions.length" class="px-3 py-2 text-gray-500">{{ 'No places found' | t }}</li>
            <li *ngFor="let p of s.suggestions" class="px-3 py-2 hover:bg-gray-100 cursor-pointer break-words" (mousedown)="choose(i, p)">{{ p.name }}</li>
          </ul>
        </div>
        <p *ngIf="pickIndex >= 0" class="text-xs text-[#d84e55] mb-2">{{ 'Click on the map to set this place.' | t }}</p>

        <div class="flex flex-wrap items-center gap-2 mb-2">
          <button type="button" class="text-sm text-blue-700 hover:underline disabled:text-gray-400" (click)="addStop()" [disabled]="stops.length >= maxPoints">+ {{ 'Add stop' | t }}</button>
          <button type="button" class="text-sm text-blue-700 hover:underline" (click)="swap()">⇅ {{ 'Swap start and destination' | t }}</button>
        </div>

        <label class="block text-xs text-gray-500 mb-1">{{ 'Leave at (optional)' | t }}</label>
        <input type="datetime-local" class="border rounded px-2 py-1.5 text-sm w-full mb-3" [(ngModel)]="departAt">

        <button type="button" class="w-full bg-[#d84e55] text-white rounded py-2 text-sm font-medium disabled:opacity-60" (click)="planRoute()" [disabled]="busy">
          {{ busy ? ('Finding routes...' | t) : ('Find routes' | t) }}
        </button>
        <p *ngIf="error" class="text-sm text-red-600 mt-2" role="alert">{{ error }}</p>
      </div>

      <!-- results -->
      <div *ngIf="result" class="mt-3">
        <p class="text-xs mb-2 px-2 py-1 rounded"
           [ngClass]="result.trafficSource === 'live' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-800'">
          {{ (result.trafficSource === 'live' ? 'Live traffic from the map service.' : 'Estimated traffic based on the time of day. Live traffic needs a map traffic key on the server.') | t }}
        </p>

        <div *ngIf="notice" class="mb-2 p-2 rounded border border-blue-300 bg-blue-50 text-sm flex items-start gap-2" role="status" aria-live="polite">
          <span class="flex-1">🔔 {{ notice }}</span>
          <button type="button" class="text-gray-500" (click)="notice = ''" [attr.aria-label]="'Dismiss' | t">✕</button>
        </div>

        <div *ngIf="suggestion" class="mb-2 p-2 rounded border border-green-300 bg-green-50 text-sm">
          <p>💡 {{ 'Route {n} is {min} min faster than the main route because of traffic.' | t:{n: suggestion.n, min: suggestion.saved} }}</p>
          <button type="button" class="mt-1 text-green-800 font-medium underline" (click)="select(suggestion.id)">{{ 'Use this route' | t }}</button>
        </div>

        <div class="flex items-center justify-between mb-2 gap-2 flex-wrap">
          <label class="text-sm text-gray-600">{{ 'Compare by' | t }}
            <select class="border rounded px-2 py-1 ml-1 text-sm" [(ngModel)]="sortBy" (ngModelChange)="resort()">
              <option value="time">{{ 'Time' | t }}</option>
              <option value="distance">{{ 'Distance' | t }}</option>
              <option value="traffic">{{ 'Traffic impact' | t }}</option>
            </select>
          </label>
          <label class="text-xs text-gray-600 flex items-center gap-1">
            <input type="checkbox" [(ngModel)]="autoRefresh" (ngModelChange)="startTimer()"> {{ 'Auto-update traffic' | t }}
          </label>
        </div>

        <div *ngFor="let r of view" (click)="select(r.id)" (keydown.enter)="select(r.id)" tabindex="0" role="button"
             class="mb-2 p-3 rounded-lg border cursor-pointer bg-white"
             [ngClass]="r.id === selectedId ? 'border-[#d84e55] ring-1 ring-[#d84e55]' : 'border-gray-200 hover:border-gray-400'">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-lg font-semibold text-gray-800">{{ fmtDur(r.trafficMinutes) }}</p>
              <p class="text-xs text-gray-500">{{ 'Route {n}' | t:{n: num(r)} }} · {{ r.distanceKm }} {{ 'km' | t }}</p>
            </div>
            <span class="text-xs px-2 py-0.5 rounded-full text-white shrink-0" [style.background]="color(r.congestion)">{{ congestionLabel(r.congestion) | t }}</span>
          </div>
          <p class="text-sm mt-1" [ngClass]="r.delayMinutes > 0 ? 'text-red-600' : 'text-green-700'">
            {{ r.delayMinutes > 0 ? ('Traffic delay: +{min} min' | t:{min: r.delayMinutes}) : ('No traffic delay' | t) }}
            <span class="text-gray-400"> · {{ 'Without traffic: {time}' | t:{time: fmtDur(r.baseMinutes)} }}</span>
          </p>
          <div class="flex flex-wrap gap-1 mt-1">
            <span *ngIf="r.id === fastestId && routes.length > 1" class="text-xs bg-green-100 text-green-800 px-2 rounded">{{ 'Fastest' | t }}</span>
            <span *ngIf="r.id === shortestId && routes.length > 1" class="text-xs bg-blue-100 text-blue-800 px-2 rounded">{{ 'Shortest' | t }}</span>
            <span *ngIf="r.id === leastTrafficId && routes.length > 1" class="text-xs bg-purple-100 text-purple-800 px-2 rounded">{{ 'Least traffic' | t }}</span>
          </div>
          <ul *ngIf="r.id === selectedId && r.incidents.length" class="mt-2 text-xs text-gray-600 list-disc pl-4">
            <li *ngFor="let inc of r.incidents">{{ incidentLabel(inc.type) | t }}: +{{ inc.delayMinutes }} {{ 'min' | t }}</li>
          </ul>
        </div>
        <p class="text-xs text-gray-400">{{ 'Updated' | t }}: {{ updatedLabel }}</p>

        <!-- save -->
        <div class="mt-3 bg-white border rounded-lg p-3">
          <p class="text-sm font-medium mb-2">{{ 'Save this route' | t }}</p>
          <div *ngIf="svc.isLoggedIn; else needLogin" class="flex gap-2">
            <input class="flex-1 min-w-0 border rounded px-2 py-1.5 text-sm" [(ngModel)]="saveName" [placeholder]="'Route name, e.g. Home to College' | t" maxlength="60">
            <button type="button" class="bg-gray-800 text-white rounded px-3 text-sm" (click)="saveRoute()">{{ 'Save' | t }}</button>
          </div>
          <ng-template #needLogin><p class="text-sm text-gray-500">{{ 'Sign in to save routes.' | t }}</p></ng-template>
          <p *ngIf="saveMsg" class="text-xs mt-1 text-gray-600">{{ saveMsg }}</p>
        </div>
      </div>

      <!-- saved routes -->
      <div *ngIf="svc.isLoggedIn" class="mt-3 bg-white border rounded-lg p-3">
        <p class="text-sm font-medium mb-2">{{ 'Saved routes' | t }}</p>
        <p *ngIf="!savedRoutes.length" class="text-sm text-gray-500">{{ 'No saved routes yet.' | t }}</p>
        <div *ngFor="let s of savedRoutes" class="flex items-center gap-2 py-1.5 border-t first:border-t-0">
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium truncate">{{ s.name }}</p>
            <p class="text-xs text-gray-500 truncate">{{ s.points[0].name }} → {{ s.points[s.points.length - 1].name }}</p>
          </div>
          <button type="button" class="text-sm text-blue-700 underline" (click)="loadSaved(s)">{{ 'Open' | t }}</button>
          <button type="button" class="text-sm text-red-600" (click)="deleteSaved(s)" [attr.aria-label]="'Delete' | t">🗑</button>
        </div>
      </div>
    </div>

    <!-- right: map -->
    <div class="min-w-0">
      <div class="lg:sticky lg:top-3">
        <div #mapEl class="w-full h-[55vh] lg:h-[calc(100vh-120px)] min-h-[320px] rounded-lg border bg-gray-100 z-0"></div>
        <div class="flex flex-wrap gap-3 text-xs text-gray-600 mt-2">
          <span><i class="inline-block w-3 h-1.5 rounded align-middle" style="background:#16a34a"></i> {{ 'Light traffic' | t }}</span>
          <span><i class="inline-block w-3 h-1.5 rounded align-middle" style="background:#f59e0b"></i> {{ 'Moderate traffic' | t }}</span>
          <span><i class="inline-block w-3 h-1.5 rounded align-middle" style="background:#dc2626"></i> {{ 'Heavy traffic' | t }}</span>
        </div>
      </div>
    </div>
  </div>
</div>`
})
export class RoutePlannerComponent implements OnInit, OnDestroy {
  @ViewChild('mapEl', { static: true }) mapEl!: ElementRef<HTMLDivElement>;

  stops: Stop[] = [this.blank(), this.blank()];
  searched: boolean[] = [];
  maxPoints = 8;
  departAt = '';
  busy = false;
  error = '';
  notice = '';
  saveName = '';
  saveMsg = '';
  pickIndex = -1;

  result: PlanResult | null = null;
  routes: PlannedRoute[] = [];
  view: PlannedRoute[] = [];
  selectedId = '';
  sortBy: 'time' | 'distance' | 'traffic' = 'time';
  autoRefresh = true;
  savedRoutes: any[] = [];

  private map: any;
  private layer: any;
  private timers: any[] = [];
  private refreshTimer: any = null;

  constructor(public svc: RoutePlannerService, public i18n: I18nService, private zone: NgZone) {}

  ngOnInit(): void {
    this.initMap();
    this.svc.info().subscribe({ next: (i) => (this.maxPoints = i.maxPoints || 8), error: () => {} });
    this.loadSavedList();
  }

  ngOnDestroy(): void {
    this.timers.forEach((t) => clearTimeout(t));
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.map) this.map.remove();
  }

  /* ---------- small helpers ---------- */
  private blank(): Stop { return { text: '', place: null, suggestions: [], open: false, loading: false }; }
  letter(i: number): string { return String.fromCharCode(65 + i); }
  placeholderFor(i: number): string {
    return i === 0 ? 'Start location' : (i === this.stops.length - 1 ? 'Destination' : 'Stop');
  }
  color(level: string): string { return LEVEL_COLOR[level] || LEVEL_COLOR['low']; }
  congestionLabel(level: string): string {
    return level === 'heavy' ? 'Heavy traffic' : level === 'moderate' ? 'Moderate traffic' : 'Light traffic';
  }
  incidentLabel(type: string): string {
    return type === 'roadworks' || type === 'road_work' ? 'Road works' : type === 'accident' ? 'Accident' : 'Congestion';
  }
  num(r: PlannedRoute): number { return Number(r.id.replace('r', '')) || 1; }
  fmtDur(min: number): string {
    const h = Math.floor(min / 60);
    const m = Math.round(min % 60);
    return h > 0 ? tr('{h} h {m} min', { h, m }) : tr('{m} min', { m });
  }
  get updatedLabel(): string {
    return this.result ? this.i18n.formatDate(this.result.updatedAt, 'medium') : '';
  }
  private errText(e: any): string {
    if (e && e.status === 0) return tr('err.network');
    const m = e && e.error && e.error.message;
    return m ? tr(m) : tr('Something went wrong. Please try again.');
  }

  get fastestId(): string { return this.best((r) => r.trafficMinutes); }
  get shortestId(): string { return this.best((r) => r.distanceKm); }
  get leastTrafficId(): string { return this.best((r) => r.delayMinutes); }
  private best(key: (r: PlannedRoute) => number): string {
    if (this.routes.length < 2) return '';
    const vals = this.routes.map(key);
    if (Math.min(...vals) === Math.max(...vals)) return '';
    return this.routes.reduce((a, b) => (key(b) < key(a) ? b : a)).id;
  }

  /** the main (first) route is slower than another one because of traffic: suggest the better one */
  get suggestion(): { id: string; n: number; saved: number } | null {
    if (this.routes.length < 2) return null;
    const main = this.routes[0];
    const fast = this.routes.reduce((a, b) => (b.trafficMinutes < a.trafficMinutes ? b : a));
    const saved = main.trafficMinutes - fast.trafficMinutes;
    if (fast.id === main.id || saved < 2 || this.selectedId === fast.id) return null;
    return { id: fast.id, n: this.num(fast), saved };
  }

  /* ---------- the stop boxes ---------- */
  addStop(): void {
    if (this.stops.length >= this.maxPoints) return;
    this.stops.splice(this.stops.length - 1, 0, this.blank());
    this.searched = [];
  }
  removeStop(i: number): void { this.stops.splice(i, 1); this.searched = []; this.pickIndex = -1; }
  move(i: number, dir: number): void {
    const j = i + dir;
    if (j < 1 || j > this.stops.length - 2) return;
    [this.stops[i], this.stops[j]] = [this.stops[j], this.stops[i]];
  }
  swap(): void {
    this.stops.reverse();
  }
  closeLater(s: Stop): void { setTimeout(() => (s.open = false), 200); }

  onType(i: number): void {
    const s = this.stops[i];
    s.place = null;
    s.open = true;
    if (this.timers[i]) clearTimeout(this.timers[i]);
    if (s.text.trim().length < 2) { s.suggestions = []; this.searched[i] = false; return; }
    s.loading = true;
    this.timers[i] = setTimeout(() => {
      const q = s.text.trim();
      this.svc.search(q).subscribe({
        next: (list) => { if (s.text.trim() === q) { s.suggestions = list; s.loading = false; this.searched[i] = true; } },
        error: () => { s.loading = false; s.suggestions = []; this.searched[i] = true; },
      });
    }, 450);
  }
  onEnter(i: number): void {
    const s = this.stops[i];
    if (s.suggestions.length) this.choose(i, s.suggestions[0]);
  }
  choose(i: number, p: Place): void {
    const s = this.stops[i];
    s.place = p;
    s.text = p.name;
    s.suggestions = [];
    s.open = false;
    this.drawMarkers();
  }
  useMyLocation(): void {
    if (!navigator.geolocation) { this.error = tr('Your browser cannot find your location.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => this.zone.run(() => this.choose(0, { name: tr('My location'), lat: pos.coords.latitude, lng: pos.coords.longitude })),
      () => this.zone.run(() => (this.error = tr('Could not get your location. Please allow location access.')))
    );
  }
  pickOnMap(i: number): void { this.pickIndex = this.pickIndex === i ? -1 : i; }

  /* ---------- the map ---------- */
  private initMap(): void {
    if (typeof L === 'undefined') { this.error = tr('The map could not be loaded. Please check your internet connection.'); return; }
    this.map = L.map(this.mapEl.nativeElement, { zoomControl: true }).setView(START_CENTER, 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap contributors',
    }).addTo(this.map);
    this.layer = L.layerGroup().addTo(this.map);
    this.map.on('click', (e: any) => {
      if (this.pickIndex < 0) return;
      this.zone.run(() => {
        const i = this.pickIndex;
        this.pickIndex = -1;
        this.choose(i, { name: `${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`, lat: e.latlng.lat, lng: e.latlng.lng });
      });
    });
    setTimeout(() => this.map && this.map.invalidateSize(), 300);
  }

  private marker(i: number, p: Place): any {
    const bg = i === 0 ? '#16a34a' : i === this.stops.length - 1 ? '#d84e55' : '#2563eb';
    const icon = L.divIcon({
      className: '',
      html: `<div style="background:${bg};color:#fff;width:26px;height:26px;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font:600 12px sans-serif">${this.letter(i)}</div>`,
      iconSize: [26, 26], iconAnchor: [13, 13],
    });
    return L.marker([p.lat, p.lng], { icon });
  }

  private drawMarkers(): void {
    if (!this.map) return;
    this.layer.clearLayers();
    const pts: any[] = [];
    this.stops.forEach((s, i) => {
      if (s.place) { this.marker(i, s.place).addTo(this.layer); pts.push([s.place.lat, s.place.lng]); }
    });
    if (pts.length === 1) this.map.setView(pts[0], 11);
    else if (pts.length > 1) this.map.fitBounds(pts, { padding: [40, 40] });
  }

  private drawRoutes(fit: boolean): void {
    if (!this.map) return;
    this.layer.clearLayers();
    const bounds: any[] = [];
    const order = [...this.routes].sort((a, b) => (a.id === this.selectedId ? 1 : 0) - (b.id === this.selectedId ? 1 : 0));
    order.forEach((r) => {
      const selected = r.id === this.selectedId;
      if (!selected) {
        L.polyline(r.geometry, { color: '#9ca3af', weight: 5, opacity: 0.8 })
          .on('click', () => this.zone.run(() => this.select(r.id))).addTo(this.layer);
      } else {
        L.polyline(r.geometry, { color: '#ffffff', weight: 9, opacity: 0.9 }).addTo(this.layer);
        r.segments.forEach((seg) => {
          const part = r.geometry.slice(seg.from, seg.to + 1);
          if (part.length > 1) L.polyline(part, { color: this.color(seg.level), weight: 6, opacity: 1 }).addTo(this.layer);
        });
        r.incidents.forEach((inc) => {
          if (inc.lat !== null && inc.lng !== null) {
            L.circleMarker([inc.lat, inc.lng], { radius: 6, color: '#7f1d1d', fillColor: '#ef4444', fillOpacity: 1 })
              .bindTooltip(`${tr(this.incidentLabel(inc.type))}: +${inc.delayMinutes} ${tr('min')}`).addTo(this.layer);
          }
        });
      }
      r.geometry.forEach((p) => bounds.push(p));
    });
    this.stops.forEach((s, i) => { if (s.place) this.marker(i, s.place).addTo(this.layer); });
    if (fit && bounds.length) this.map.fitBounds(bounds, { padding: [40, 40] });
  }

  /* ---------- planning ---------- */
  select(id: string): void {
    this.selectedId = id;
    this.drawRoutes(false);
  }
  resort(): void {
    const key: { [k: string]: (r: PlannedRoute) => number } = {
      time: (r) => r.trafficMinutes, distance: (r) => r.distanceKm, traffic: (r) => r.delayMinutes,
    };
    const f = key[this.sortBy];
    this.view = [...this.routes].sort((a, b) => f(a) - f(b) || a.trafficMinutes - b.trafficMinutes);
  }

  /** fills in any box where the user typed a name but did not pick from the list */
  private async resolveStops(): Promise<boolean> {
    for (const s of this.stops) {
      if (s.place) continue;
      const q = s.text.trim();
      if (q.length < 2) return false;
      const list = await firstValueFrom(this.svc.search(q));
      if (!list.length) { this.error = tr('We could not find "{place}". Try a different name.', { place: q }); return false; }
      s.place = list[0];
      s.text = list[0].name;
    }
    return true;
  }

  async planRoute(): Promise<void> {
    this.error = '';
    this.notice = '';
    this.busy = true;
    try {
      if (!(await this.resolveStops())) {
        if (!this.error) this.error = tr('Please fill in the start and the destination.');
        return;
      }
      const points = this.stops.map((s) => s.place as Place);
      const res = await firstValueFrom(this.svc.plan(points, this.departAtIso()));
      this.applyResult(res, true);
      this.startTimer();
    } catch (e: any) {
      this.error = this.errText(e);
    } finally {
      this.busy = false;
    }
  }

  private departAtIso(): string | undefined {
    if (!this.departAt) return undefined;
    const d = new Date(this.departAt);
    return isNaN(d.getTime()) ? undefined : d.toISOString();
  }

  private applyResult(res: PlanResult, first: boolean): void {
    this.result = res;
    this.routes = res.routes;
    if (first || !this.routes.some((r) => r.id === this.selectedId)) {
      this.selectedId = this.routes.reduce((a, b) => (b.trafficMinutes < a.trafficMinutes ? b : a)).id;
    }
    this.resort();
    this.drawRoutes(first);
  }

  /* ---------- live updates while the page is open ---------- */
  startTimer(): void {
    if (this.refreshTimer) { clearInterval(this.refreshTimer); this.refreshTimer = null; }
    if (!this.autoRefresh || !this.result) return;
    this.refreshTimer = setInterval(() => this.refreshSilently(), REFRESH_MS);
  }

  private async refreshSilently(): Promise<void> {
    if (document.hidden || this.busy || !this.result) return;
    try {
      const points = this.stops.map((s) => s.place).filter((p): p is Place => !!p);
      if (points.length < 2) return;
      const oldRoutes = this.routes;
      const oldFastest = oldRoutes.length ? oldRoutes.reduce((a, b) => (b.trafficMinutes < a.trafficMinutes ? b : a)).id : '';
      const res = await firstValueFrom(this.svc.plan(points, this.departAtIso()));
      const notes: string[] = [];
      const before = oldRoutes.find((r) => r.id === this.selectedId);
      const after = res.routes.find((r) => r.id === this.selectedId);
      if (before && after && Math.abs(after.trafficMinutes - before.trafficMinutes) >= 2) {
        const diff = after.trafficMinutes - before.trafficMinutes;
        notes.push(tr(diff > 0
          ? 'Traffic got worse: Route {n} now takes {time} ({diff} min more).'
          : 'Traffic improved: Route {n} now takes {time} ({diff} min less).',
          { n: this.num(after), time: this.fmtDur(after.trafficMinutes), diff: Math.abs(diff) }));
      }
      const newFastest = res.routes.reduce((a, b) => (b.trafficMinutes < a.trafficMinutes ? b : a));
      if (oldFastest && newFastest.id !== oldFastest && res.routes.length > 1) {
        notes.push(tr('Route {n} is now the fastest.', { n: this.num(newFastest) }));
      }
      this.zone.run(() => {
        if (notes.length) this.notice = notes.join(' ');
        this.applyResult(res, false);
      });
    } catch {
      // a failed background refresh is ignored; the next one tries again
    }
  }

  /* ---------- saved routes ---------- */
  private loadSavedList(): void {
    if (!this.svc.isLoggedIn) return;
    this.svc.saved().subscribe({ next: (list) => (this.savedRoutes = list), error: () => {} });
  }
  saveRoute(): void {
    this.saveMsg = '';
    const name = this.saveName.trim();
    if (!name) { this.saveMsg = tr('Please give the route a name.'); return; }
    const points = this.stops.map((s) => s.place).filter((p): p is Place => !!p);
    if (points.length < 2) { this.saveMsg = tr('Please fill in the start and the destination.'); return; }
    this.svc.save(name, points).subscribe({
      next: (row) => { this.savedRoutes = [row, ...this.savedRoutes]; this.saveName = ''; this.saveMsg = tr('Route saved.'); },
      error: (e) => (this.saveMsg = this.errText(e)),
    });
  }
  loadSaved(s: any): void {
    this.stops = (s.points as Place[]).map((p) => ({ text: p.name, place: p, suggestions: [], open: false, loading: false }));
    this.searched = [];
    this.planRoute();
  }
  deleteSaved(s: any): void {
    this.svc.remove(s._id).subscribe({
      next: () => (this.savedRoutes = this.savedRoutes.filter((x) => x._id !== s._id)),
      error: (e) => (this.saveMsg = this.errText(e)),
    });
  }
}
