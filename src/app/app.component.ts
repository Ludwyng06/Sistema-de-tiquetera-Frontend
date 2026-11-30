import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { IonicModule, MenuController } from '@ionic/angular';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService } from './services/auth.service';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
import {
  triangle,
  ellipse,
  square,
  logOut,
  restaurantOutline,
  peopleOutline,
  personOutline,
  person,
  lockClosed,
  informationCircleOutline,
  checkmarkCircle,
  downloadOutline,
  cashOutline,
  receiptOutline,
  searchOutline,
  cardOutline,
  documentTextOutline,
  search,
  add,
  people,
  time,
  fastFoodOutline,
  ticketOutline,
  barChartOutline,
  arrowBack,
  close,
  restaurant,
  list,
  addCircle,
  eyeOutline,
  settingsOutline,
  logOutOutline,
  closeOutline,
  addCircleOutline,
  alertCircle,
  alertCircleOutline,
  analytics,
  arrowBackOutline,
  arrowDown,
  basketOutline,
  bulbOutline,
  cafeOutline,
  calendar,
  calendarOutline,
  card,
  checkmarkCircleOutline,
  checkmarkOutline,
  chevronBack,
  chevronDownCircleOutline,
  chevronForward,
  chevronForwardOutline,
  closeCircle,
  closeCircleOutline,
  create,
  createOutline,
  eye,
  helpCircle,
  informationCircle,
  listOutline,
  locationOutline,
  lockClosedOutline,
  menuOutline,
  optionsOutline,
  personAdd,
  personCircle,
  personCircleOutline,
  pricetagOutline,
  refresh,
  refreshOutline,
  removeCircle,
  save,
  saveOutline,
  settings,
  shieldCheckmark,
  statsChartOutline,
  timeOutline,
  trash,
  trashOutline,
  walletOutline,
  warning
} from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: true,
  imports: [IonicModule, CommonModule],
})
export class AppComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  showMenu = false;

  constructor(
    private router: Router,
    private authService: AuthService,
    private menuCtrl: MenuController
  ) {
    addIcons({
      triangle,
      ellipse,
      square,
      logOut,
      restaurantOutline,
      peopleOutline,
      personOutline,
      person,
      lockClosed,
      informationCircleOutline,
      checkmarkCircle,
      downloadOutline,
      cashOutline,
      receiptOutline,
      searchOutline,
      cardOutline,
      documentTextOutline,
      search,
      add,
      people,
      time,
      fastFoodOutline,
      ticketOutline,
      barChartOutline,
      arrowBack,
      close,
      restaurant,
      list,
      addCircle,
      eyeOutline,
      settingsOutline,
      logOutOutline,
      closeOutline,
      addCircleOutline,
      alertCircle,
      alertCircleOutline,
      analytics,
      arrowBackOutline,
      arrowDown,
      basketOutline,
      bulbOutline,
      cafeOutline,
      calendar,
      calendarOutline,
      card,
      checkmarkCircleOutline,
      checkmarkOutline,
      chevronBack,
      chevronDownCircleOutline,
      chevronForward,
      chevronForwardOutline,
      closeCircle,
      closeCircleOutline,
      create,
      createOutline,
      eye,
      helpCircle,
      informationCircle,
      listOutline,
      locationOutline,
      lockClosedOutline,
      menuOutline,
      optionsOutline,
      personAdd,
      personCircle,
      personCircleOutline,
      pricetagOutline,
      refresh,
      refreshOutline,
      removeCircle,
      save,
      saveOutline,
      settings,
      shieldCheckmark,
      statsChartOutline,
      timeOutline,
      trash,
      trashOutline,
      walletOutline,
      warning
    });
  }

  ngOnInit() {
    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const isAdminPage = event.url.includes('/admin');
        this.showMenu = isAdminPage;
        
        if (isAdminPage) {
          // Habilitar el menú en páginas de admin
          this.menuCtrl.enable(true, 'admin-menu');
          console.log('Menú habilitado para página:', event.url);
        } else {
          // Deshabilitar y cerrar el menú si no estamos en páginas de admin
          this.menuCtrl.enable(false, 'admin-menu');
          this.menuCtrl.close('admin-menu');
          console.log('Menú deshabilitado para página:', event.url);
        }
      }
    });
  }

  async openMenu() {
    try {
      console.log('Intentando abrir menú...');
      const isEnabled = await this.menuCtrl.isEnabled('admin-menu');
      console.log('¿Menú habilitado?', isEnabled);
      
      if (isEnabled) {
        const result = await this.menuCtrl.open('admin-menu');
        console.log('Resultado de abrir menú:', result);
      } else {
        console.log('El menú no está habilitado');
        // Forzar habilitar y luego abrir
        await this.menuCtrl.enable(true, 'admin-menu');
        await this.menuCtrl.open('admin-menu');
      }
    } catch (error) {
      console.error('Error al abrir el menú:', error);
    }
  }

  async closeMenu() {
    try {
      await this.menuCtrl.close('admin-menu');
      console.log('Menú cerrado exitosamente');
    } catch (error) {
      console.error('Error al cerrar el menú:', error);
    }
  }

  async navigateToSection(route: string) {
    await this.menuCtrl.close('admin-menu');
    this.router.navigate(['/admin/' + route]);
  }

  async logout() {
    await this.menuCtrl.close('admin-menu');
    await this.authService.logout();
  }
}
