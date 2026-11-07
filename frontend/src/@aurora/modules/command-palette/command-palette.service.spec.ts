import { TestBed } from '@angular/core/testing';
import { CommandPaletteService } from './command-palette.service';

describe('CommandPaletteService', () => {
  function create(): CommandPaletteService {
    return TestBed.inject(CommandPaletteService);
  }

  it('starts closed', () => {
    expect(create().isOpen()).toBe(false);
  });

  it('opens and closes', () => {
    const service = create();

    service.open();
    expect(service.isOpen()).toBe(true);

    service.close();
    expect(service.isOpen()).toBe(false);
  });

  it('keeps it open when opened twice and closed when closed twice', () => {
    const service = create();

    service.open();
    service.open();
    expect(service.isOpen()).toBe(true);

    service.close();
    service.close();
    expect(service.isOpen()).toBe(false);
  });

  it('toggles from either state', () => {
    const service = create();

    service.toggle();
    expect(service.isOpen()).toBe(true);

    service.toggle();
    expect(service.isOpen()).toBe(false);
  });
});
