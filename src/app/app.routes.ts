import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { AboutComponent } from './about/about.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { AdminComponent } from './admin/admin.component';
import { UserComponent } from './user/user.component';
import { adminGuard, authGuard, residentGuard } from './guards';
import { ApartmanmeterComponent } from './apartmanmeter/apartmanmeter.component';
import { AdminmetersComponent } from './adminmeters/adminmeters.component';
import { AnnouncementComponent } from './announcement/announcement.component';
import { ProfileComponent } from './profile/profile.component';

export const routes: Routes = [
    { path: '', redirectTo: 'home', pathMatch: 'full' },
    { path: 'home', component: HomeComponent },
    { path: 'about', component: AboutComponent },
    { path: 'login', component: LoginComponent },
    { path: 'register', component: RegisterComponent },
    { path: 'user', component: UserComponent, canActivate: [residentGuard] },
    { path: 'admin', component: AdminComponent, canActivate: [adminGuard] },
    { path: 'adminmeters', component: AdminmetersComponent, canActivate: [adminGuard] },
    { path: 'apartmanmeter', component: ApartmanmeterComponent, canActivate: [residentGuard] },
    { path: 'announcement', component: AnnouncementComponent, canActivate: [authGuard] },
    { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },
];