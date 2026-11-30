import { formatAdminCop } from '../admin-cop.pipe';
import { AdminSessionComponent } from '../admin-session.component';
import { apiErrorMessage } from '../../services/api-feedback';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService, UserDTO } from 'src/app/services/users.service';
import { TiqueteraService } from 'src/app/services/tiquetera.service';

@Component({
  selector: 'app-tiquetera-crear',
  templateUrl: './tiquetera-crear.component.html',
  styleUrls: ['./tiquetera-crear.component.scss'],
  standalone: true,
  imports: [AdminSessionComponent, CommonModule, IonicModule, ReactiveFormsModule]
})
export class TiqueteraCrearComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  tiqueteraForm!: FormGroup;
  userForm!: FormGroup;
  showUserForm = false;
  usuarios: any[] = [];
  filteredUsuarios: any[] = [];
  searchControl = new FormControl('');
  searching = false;
  loading = false;
  created = false;
  errorMessage: string | null = null;
  formattedPrice: string = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private toastController: ToastController,
    private userService: UserService,
    private tiqueteraService: TiqueteraService
  ) {}

  ngOnInit() {
    this.tiqueteraForm = this.fb.group({
      cliente_id: ['', Validators.required],
      cantidadTickets: [30, [Validators.required, Validators.min(1)]],
      price: [225000, [Validators.required, Validators.min(1)]],
      fechaVencimiento: [null]
    });
    this.userForm = this.fb.group({
      nombre: ['', Validators.required],
      usuario: ['', Validators.required],
      contrasena: ['', [Validators.required, Validators.minLength(6)]],
      cedula: ['', Validators.required],
      pin: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(4), Validators.pattern(/^[0-9]{4}$/)]]
    });
    this.formattedPrice = this.formatPrice(this.tiqueteraForm.get('price')?.value);
    this.tiqueteraForm.get('price')?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(val => {
      this.formattedPrice = this.formatPrice(val);
    });

    // Cargar clientes reales
    this.userService.getByRole('cliente').subscribe({
      next: clientes => { this.usuarios = clientes; this.filteredUsuarios = clientes; },
      error: error => { this.errorMessage = apiErrorMessage(error); }
    });

    // Filtrar clientes por nombre completo en tiempo real
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(val => {
      const search = (val || '').toString().toLowerCase();
      this.filteredUsuarios = this.usuarios.filter(u =>
        u.nombre && u.nombre.toLowerCase().includes(search)
      );
    });
  }

  formatPrice(value: any): string {
    if (value === null || value === undefined || value === '') return '';
    const num = Number(value.toString().replace(/[^0-9]/g, ''));
    if (isNaN(num)) return '';
    return formatAdminCop(num);
  }

  onPriceInput(event: any) {
    const raw = event.target.value.replace(/[^0-9]/g, '');
    const num = Number(raw);
    this.tiqueteraForm.get('price')?.setValue(num, { emitEvent: true });
  }

  volver() {
    this.router.navigate(['/admin/tiqueteras']);
  }

  toggleUserForm() {
    this.showUserForm = !this.showUserForm;
    if (this.showUserForm) {
      this.userForm.reset();
    }
  }

  selectUser(user: any) {
    this.tiqueteraForm.patchValue({ cliente_id: user.id });
    this.filteredUsuarios = [];
    this.searchControl.setValue('');
  }

  createUser() {
    if (this.userForm.invalid || this.loading) return;
    this.loading = true;
    this.errorMessage = null;
    this.userService.create(this.userForm.value).subscribe({
      next: async nuevoUsuario => {
        this.usuarios.push(nuevoUsuario);
        this.tiqueteraForm.patchValue({ cliente_id: nuevoUsuario.id });
        this.showUserForm = false;
        this.loading = false;
        const toast = await this.toastController.create({ message: 'Cliente creado exitosamente', duration: 2000, color: 'success' });
        await toast.present();
      },
      error: error => { this.errorMessage = apiErrorMessage(error); this.loading = false; }
    });
  }

  createTiquetera() {
    if (this.tiqueteraForm.invalid || this.loading || this.created) return;
    const tickets = Number(this.tiqueteraForm.value.cantidadTickets);
    if (!Number.isSafeInteger(tickets) || tickets <= 0 || tickets > 2147483647) {
      this.errorMessage = 'Ingrese una cantidad entera de tickets mayor a cero.';
      return;
    }
    this.errorMessage = null;
    this.loading = true;
    const formValue = this.tiqueteraForm.value;
    const payload: any = {
      cliente_id: formValue.cliente_id,
      saldoInicial: tickets,
      price: formValue.price,
      fechaVencimiento: formValue.fechaVencimiento ? new Date(formValue.fechaVencimiento) : undefined
    };
    this.tiqueteraService.createTiquetera(payload).subscribe({
      next: async () => {
        this.created = true;
        this.loading = false;
        const toast = await this.toastController.create({
          message: 'Tiquetera creada exitosamente',
          duration: 2000,
          color: 'success'
        });
        toast.present();
        setTimeout(() => {
          this.router.navigate(['/admin/tiqueteras']);
        }, 1500);
      },
      error: async (err) => {
        this.loading = false;
        const toast = await this.toastController.create({
          message: apiErrorMessage(err),
          duration: 2500,
          color: 'danger'
        });
        toast.present();
      }
    });
  }
}
