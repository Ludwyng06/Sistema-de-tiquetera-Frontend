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
  imports: [CommonModule, IonicModule, ReactiveFormsModule]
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
      pin: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(4)]]
    });
    this.formattedPrice = this.formatPrice(this.tiqueteraForm.get('price')?.value);
    this.tiqueteraForm.get('price')?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(val => {
      this.formattedPrice = this.formatPrice(val);
    });

    // Cargar clientes reales
    this.userService.getByRole('cliente').subscribe(clientes => {
      this.usuarios = clientes;
      this.filteredUsuarios = clientes;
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
    return '$ ' + num.toLocaleString('es-CO');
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
    if (this.userForm.invalid) return;
    this.loading = true;
    // Aquí deberías llamar a la API para crear el usuario
    setTimeout(async () => {
      // Simulación de creación exitosa
      const nuevoUsuario = { ...this.userForm.value, id: Date.now().toString() };
      this.usuarios.push(nuevoUsuario);
      this.tiqueteraForm.patchValue({ cliente_id: nuevoUsuario.id });
      this.showUserForm = false;
      this.loading = false;
      const toast = await this.toastController.create({
        message: 'Usuario creado exitosamente',
        duration: 2000,
        color: 'success'
      });
      toast.present();
    }, 1000);
  }

  createTiquetera() {
    if (this.tiqueteraForm.invalid) return;
    this.loading = true;
    const formValue = this.tiqueteraForm.value;
    const payload: any = {
      cliente_id: formValue.cliente_id,
      saldoInicial: formValue.cantidadTickets,
      price: formValue.price,
      fechaVencimiento: formValue.fechaVencimiento ? new Date(formValue.fechaVencimiento) : undefined
    };
    this.tiqueteraService.createTiquetera(payload).subscribe({
      next: async () => {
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
          message: 'Error al crear la tiquetera',
          duration: 2500,
          color: 'danger'
        });
        toast.present();
      }
    });
  }
} 