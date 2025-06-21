import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ListaOrdenesPage } from './lista-ordenes.page';

describe('ListaOrdenesPage', () => {
  let component: ListaOrdenesPage;
  let fixture: ComponentFixture<ListaOrdenesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ListaOrdenesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
