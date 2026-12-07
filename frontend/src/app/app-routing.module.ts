import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LandingPageComponent } from './Component/landing-page/landing-page.component';
import { SelectbusPageComponent } from './Component/selectbus-page/selectbus-page.component';
import { PaymentPageComponent } from './Component/payment-page/payment-page.component';
import { ProfilePageComponent } from './Component/profile-page/profile-page.component';
import { CommunityFeedComponent } from './Component/community/community-feed.component';
import { PostFormComponent } from './Component/community/post-form.component';
import { PostDetailComponent } from './Component/community/post-detail.component';
import { CommunityUserComponent } from './Component/community/community-user.component';
import { ModerationComponent } from './Component/community/moderation.component';
import { NotificationsPageComponent } from './Component/notifications/notifications-page.component';
import { AdminNotificationsComponent } from './Component/notifications/admin-notifications.component';
import { RoutePlannerComponent } from './Component/route-planner/route-planner.component';
const routes: Routes = [
  {path: '',component:LandingPageComponent},
  {path: 'select-bus',component:SelectbusPageComponent},
  {path:'payment',component:PaymentPageComponent},
  {path:'profile',component:ProfilePageComponent},
  // Task 1: community
  {path:'community',component:CommunityFeedComponent},
  {path:'community/new',component:PostFormComponent},
  {path:'community/post/:id',component:PostDetailComponent},
  {path:'community/user/:id',component:CommunityUserComponent},
  {path:'community/moderation',component:ModerationComponent},
  // Task 2: notifications
  {path:'notifications',component:NotificationsPageComponent},
  {path:'admin/notifications',component:AdminNotificationsComponent},
  // Task 4: route planner
  {path:'route-planner',component:RoutePlannerComponent}
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
