import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AsyncValidatorFn, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Cliente } from './admin-clientes.component';
import { UserService } from 'src/app/services/users.service';
import { Observable, of, timer } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';

@Component({
  selector: 'app-cliente-form',
  templateUrl: './cliente-form.component.html',
  styleUrls: ['./cliente-form.component.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, ReactiveFormsModule]
})
export class ClienteFormComponent implements OnInit {
  clienteForm: FormGroup;
  cliente: Cliente | null = null;
  loading = true;
  saving = false;
  error: string | null = null;
  success: string | null = null;
  clienteId: string | null = null;
  isEditing = false;
  formSubmitted: boolean = false;

  constructor(
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private toastController: ToastController,
    private userService: UserService
  ) {
    this.clienteForm = this.formBuilder.group({
      nombre: ['', {
        validators: [Validators.required, Validators.minLength(2)],
        asyncValidators: [this.uniqueValidator('nombre')],
        updateOn: 'change'
      }],
      cedula: ['', [Validators.required, Validators.pattern(/^[0-9]+$/)]],
      usuario: ['', {
        validators: [Validators.required, Validators.minLength(3)],
        asyncValidators: [this.uniqueValidator('usuario')],
        updateOn: 'change'
      }],
      contrasena: ['', [Validators.required, Validators.minLength(6)]],
      pin: ['', {
        validators: [Validators.required, Validators.minLength(4), Validators.maxLength(4)],
        asyncValidators: [this.uniqueValidator('pin')],
        updateOn: 'change'
      }],
      activo: [true, Validators.required]
    });
  }

  ngOnInit() {
    this.clienteId = this.route.snapshot.paramMap.get('id');
    this.isEditing = !!this.clienteId;
    
    if (this.isEditing && this.clienteId) {
      this.loadCliente();
      this.clienteForm.get('contrasena')?.setValidators(null);
      this.clienteForm.get('contrasena')?.updateValueAndValidity();
    } else {
      this.loading = false;
    }
  }

  loadCliente() {
    this.loading = true;
    this.error = null;

    // Aquí iría la llamada a la API
    // this.clienteService.getClienteById(this.clienteId!).subscribe(...)
    
    // Simulación con datos mock
    setTimeout(() => {
      const clientesMock = this.getClientesMock();
      this.cliente = clientesMock.find(c => c.id === this.clienteId) || null;
      
      if (this.cliente) {
        this.populateForm();
        this.loading = false;
      } else {
        this.error = 'Cliente no encontrado';
        this.loading = false;
      }
    }, 500);
  }

  populateForm() {
    if (this.cliente) {
      this.clienteForm.patchValue({
        nombre: this.cliente.nombre,
        cedula: this.cliente.cedula || '',
        usuario: this.cliente.usuario || '',
        pin: this.cliente.pin || '',
        activo: this.cliente.activo
      });
    }
  }

  async onSubmit() {
    this.formSubmitted = true;
    if (this.clienteForm.invalid) {
      this.markFormGroupTouched(this.clienteForm);
      const toast = await this.toastController.create({
        message: 'Por favor, corrija los errores del formulario.',
        duration: 3000,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    this.saving = true;
    this.error = null;
    this.success = null;

    const formData = this.clienteForm.value;
    
    try {
      if (this.isEditing) {
        if (!formData.contrasena) {
          delete formData.contrasena;
        }
        await this.updateCliente(formData);
      } else {
        await this.createCliente(formData);
      }
    } catch (error: any) {
      console.error('Error al guardar cliente:', error);
      this.error = error.message || 'Error al guardar el cliente. Por favor, intente nuevamente.';
      this.saving = false;
    }
  }

  async createCliente(formData: any) {
    this.userService.create(formData).subscribe({
      next: async () => {
        this.success = 'Cliente creado exitosamente';
        this.saving = false;
        
        const toast = await this.toastController.create({
          message: 'Cliente creado exitosamente',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        
        setTimeout(() => {
          this.router.navigate(['/admin/clientes']);
        }, 1500);
      },
      error: async (err) => {
        this.error = err.error?.message || 'Error al crear el cliente';
        this.saving = false;
      }
    });
  }

  async updateCliente(formData: any) {
    if (!this.clienteId) return;

    this.userService.update(this.clienteId, formData).subscribe({
      next: async () => {
        this.success = 'Cliente actualizado exitosamente';
        this.saving = false;
        
        const toast = await this.toastController.create({
          message: 'Cliente actualizado exitosamente',
          duration: 2000,
          color: 'success'
        });
        await toast.present();
        
        setTimeout(() => {
          this.router.navigate(['/admin/clientes']);
        }, 1500);
      },
      error: async (err) => {
        this.error = err.error?.message || 'Error al actualizar el cliente';
        this.saving = false;
      }
    });
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
      
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  // Getters para validaciones
  get nombre() { return this.clienteForm.get('nombre'); }
  get cedula() { return this.clienteForm.get('cedula'); }
  get usuario() { return this.clienteForm.get('usuario'); }
  get pin() { return this.clienteForm.get('pin'); }

  // Métodos auxiliares
  isFieldInvalid(fieldName: string): boolean {
    const field = this.clienteForm.get(fieldName);
    return !!(field && field.invalid && (field.touched || field.dirty || this.formSubmitted));
  }

  getFieldError(fieldName: string): string {
    const field = this.clienteForm.get(fieldName);
    if (!field || !field.errors || !(field.touched || field.dirty || this.formSubmitted)) return '';
    if (field.errors['required']) return `${this.getFieldLabel(fieldName)} es requerido`;
    if (field.errors['minlength']) return `${this.getFieldLabel(fieldName)} debe tener al menos ${field.errors['minlength'].requiredLength} caracteres`;
    if (field.errors['maxlength']) return `${this.getFieldLabel(fieldName)} debe tener máximo ${field.errors['maxlength'].requiredLength} caracteres`;
    if (field.errors['pattern']) {
      if (fieldName === 'cedula') return 'La cédula debe contener solo números';
      return `${this.getFieldLabel(fieldName)} no tiene un formato válido`;
    }
    if (field.errors['nombreOcupado']) return 'Ya existe, intenta con otro.';
    if (field.errors['usuarioOcupado']) return 'Ya existe, intenta con otro.';
    if (field.errors['pinOcupado']) return 'Ya existe, intenta con otro.';
    // Si hay otros errores, mostrar el primero
    const firstKey = Object.keys(field.errors)[0];
    return field.errors[firstKey] || 'Campo inválido';
  }

  getFieldLabel(fieldName: string): string {
    switch (fieldName) {
      case 'nombre': return 'Nombre completo';
      case 'cedula': return 'Cédula';
      case 'usuario': return 'Nombre de usuario';
      case 'pin': return 'PIN';
      default: return fieldName;
    }
  }

  volver() {
    if (this.isEditing && this.clienteId) {
      this.router.navigate(['/admin/clientes/detalle', this.clienteId]);
    } else {
      this.router.navigate(['/admin/clientes']);
    }
  }

  // Datos mock (igual que el componente principal)
  getClientesMock(): Cliente[] {
    return [
      {
        id: '1',
        nombre: 'Juan Carlos Pérez',
        cedula: '12345678',
        usuario: 'juan.perez',
        pin: '1234',
        activo: true,
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
        rol: 'cliente',
        totalTiqueteras: 3,
        tiqueterasActivas: 2
      },
      {
        id: '2',
        nombre: 'María Fernanda López',
        cedula: '87654321',
        usuario: 'maria.lopez',
        pin: '5678',
        activo: true,
        createdAt: new Date('2024-02-10'),
        updatedAt: new Date('2024-02-20'),
        rol: 'cliente',
        totalTiqueteras: 1,
        tiqueterasActivas: 1
      },
      {
        id: '3',
        nombre: 'Carlos Eduardo Martínez',
        cedula: '11223344',
        usuario: 'carlos.martinez',
        pin: '9012',
        activo: false,
        createdAt: new Date('2024-01-08'),
        updatedAt: new Date('2024-03-01'),
        rol: 'cliente',
        totalTiqueteras: 0,
        tiqueterasActivas: 0
      }
    ];
  }

  // Validación asíncrona de unicidad usando la API real
  uniqueValidator(fieldName: 'nombre' | 'usuario' | 'pin'): AsyncValidatorFn {
    return (control: AbstractControl): Observable<ValidationErrors | null> => {
      if (!control.value) {
        return of(null);
      }
      return timer(300).pipe(
        switchMap(() => {
          let check$: Observable<boolean>;
          switch (fieldName) {
            case 'nombre':
              check$ = this.userService.checkNombreExists(control.value);
              break;
            case 'usuario':
              check$ = this.userService.checkUsernameExists(control.value);
              break;
            case 'pin':
              check$ = this.userService.checkPinExists(control.value);
              break;
          }
          return check$;
        }),
        map(exists => {
          if (this.isEditing && this.cliente && (this.cliente as any)[fieldName] === control.value) {
            return null;
          }
          return exists ? { [`${fieldName}Ocupado`]: true } : null;
        }),
        catchError(() => of(null))
      );
    };
  }
} 