import { MatTooltipModule } from '@angular/material/tooltip';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import {MatMenuModule} from '@angular/material/menu';
import {MatButtonModule} from '@angular/material/button';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './Component/navbar/navbar.component';
import { FooterComponent } from './Component/footer/footer.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { LandingPageComponent } from './Component/landing-page/landing-page.component';
import {MatDatepickerModule} from '@angular/material/datepicker';
import {provideNativeDateAdapter} from '@angular/material/core';
import { MatDialogModule} from '@angular/material/dialog';
import { DialogComponent } from './Component/landing-page/dialog/dialog.component';
import {MatTableModule} from '@angular/material/table';
import { FormsModule } from '@angular/forms';
import { SelectbusPageComponent } from './Component/selectbus-page/selectbus-page.component';
import { HeaderComponent } from './Component/selectbus-page/header/header.component';
import { LeftComponent } from './Component/selectbus-page/left/left.component';
import { RightComponent } from './Component/selectbus-page/right/right.component';
import {MatIconModule} from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { SortingBarComponent } from './Component/selectbus-page/right/sorting-bar/sorting-bar.component';
import { BusBoxComponent } from './Component/selectbus-page/right/bus-box/bus-box.component'; 
import {MatDividerModule} from '@angular/material/divider';
import {MatSidenavModule} from '@angular/material/sidenav';
import { BottomTabComponent } from './Component/selectbus-page/right/bus-book/bottom-tab/bottom-tab.component';
import { ViewSeatsComponent } from './Component/selectbus-page/right/view-seats/view-seats.component';
import { FormDrawerComponent } from './Component/selectbus-page/right/form-drawer/form-drawer.component';
import { SmallSeatsComponent } from './Component/selectbus-page/right/small-seats/small-seats.component';
import { BusBookingFormComponent } from './Component/selectbus-page/right/bus-booking-form/bus-booking-form.component';
import { PaymentPageComponent } from './Component/payment-page/payment-page.component';
import { ProfilePageComponent } from './Component/profile-page/profile-page.component';
import { MyTripComponent } from './Component/profile-page/my-trip/my-trip.component';
import { HttpClientModule } from '@angular/common/http';
// Task 1: community
import { PostCardComponent } from './Component/community/post-card.component';
import { CommunityFeedComponent } from './Component/community/community-feed.component';
import { PostFormComponent } from './Component/community/post-form.component';
import { PostDetailComponent } from './Component/community/post-detail.component';
import { CommunityUserComponent } from './Component/community/community-user.component';
import { ModerationComponent } from './Component/community/moderation.component';
// Task 2: notifications
import { NotificationBellComponent } from './Component/notifications/notification-bell.component';
import { NotificationToastComponent } from './Component/notifications/notification-toast.component';
import { NotificationsPageComponent } from './Component/notifications/notifications-page.component';
import { AdminNotificationsComponent } from './Component/notifications/admin-notifications.component';
// Task 3: languages (i18n)
import { RoutePlannerComponent } from './Component/route-planner/route-planner.component';
import { TranslatePipe, TdatePipe, NotifTextPipe } from './i18n/translate.pipe';
import { ThemeToggleComponent } from './theme/theme-toggle.component';
import { LanguageSelectorComponent } from './i18n/language-selector.component';
@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    FooterComponent,
    LandingPageComponent,
    DialogComponent,
    SelectbusPageComponent,
    HeaderComponent,
    LeftComponent,
    RightComponent,
    SortingBarComponent,
    BusBoxComponent,
    BottomTabComponent,
    ViewSeatsComponent,
    FormDrawerComponent,
    SmallSeatsComponent,
    BusBookingFormComponent,
    PaymentPageComponent,
    ProfilePageComponent,
    MyTripComponent,
    PostCardComponent,
    CommunityFeedComponent,
    PostFormComponent,
    PostDetailComponent,
    CommunityUserComponent,
    ModerationComponent,
    NotificationBellComponent,
    NotificationToastComponent,
    NotificationsPageComponent,
    AdminNotificationsComponent,
    TranslatePipe,
    TdatePipe,
    NotifTextPipe,
    RoutePlannerComponent,
    LanguageSelectorComponent,
    ThemeToggleComponent
  ],
  imports: [
    MatTooltipModule,
    BrowserModule,
    AppRoutingModule,
    MatMenuModule,
    MatButtonModule,
    BrowserAnimationsModule,
    MatDatepickerModule,
    MatDialogModule,
    MatTableModule,
    FormsModule,
    MatIconModule,
    CommonModule,
    MatSidenavModule,
    MatDividerModule,
    HttpClientModule
  ],
  providers: [provideNativeDateAdapter()],
  bootstrap: [AppComponent]
})
export class AppModule { }
