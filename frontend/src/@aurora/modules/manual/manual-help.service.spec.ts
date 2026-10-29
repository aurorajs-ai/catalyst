import { TestBed } from '@angular/core/testing';
import { ManualHelpService } from './manual-help.service';

describe('ManualHelpService', () => {
  it('is closed with no chapter at first', () => {
    const help = TestBed.inject(ManualHelpService);

    expect(help.isOpen()).toBe(false);
    expect(help.chapterId()).toBeNull();
  });

  it('openSearch() opens the panel without a chapter', () => {
    const help = TestBed.inject(ManualHelpService);

    help.openSearch();

    expect(help.isOpen()).toBe(true);
    expect(help.chapterId()).toBeNull();
  });

  it('openHelp() opens the panel on that chapter', () => {
    const help = TestBed.inject(ManualHelpService);

    help.openHelp('iam.users');

    expect(help.isOpen()).toBe(true);
    expect(help.chapterId()).toBe('iam.users');
  });

  it('openSearch() after openHelp() drops the chapter', () => {
    const help = TestBed.inject(ManualHelpService);
    help.openHelp('iam.users');

    help.openSearch();

    expect(help.isOpen()).toBe(true);
    expect(help.chapterId()).toBeNull();
  });

  it('close() closes the panel and clears the chapter', () => {
    const help = TestBed.inject(ManualHelpService);
    help.openHelp('iam.users');

    help.close();

    expect(help.isOpen()).toBe(false);
    expect(help.chapterId()).toBeNull();
  });
});
