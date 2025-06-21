import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ComidaSeleccionModalComponent } from './comida-seleccion-modal.component';

describe('ComidaSeleccionModalComponent', () => {
  let component: ComidaSeleccionModalComponent;
  let fixture: ComponentFixture<ComidaSeleccionModalComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ComidaSeleccionModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ComidaSeleccionModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
