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

  describe('location history', () => {
    it('openHelp() starts a history of one entry', () => {
      const help = TestBed.inject(ManualHelpService);

      help.openHelp('iam.users', 'iam.users--create');

      expect(help.location()).toEqual({ chapterId: 'iam.users', sectionId: 'iam.users--create' });
      expect(help.canGoBack()).toBe(false);
      expect(help.canGoForward()).toBe(false);
    });

    it('openHelp() without a section stores a null section', () => {
      const help = TestBed.inject(ManualHelpService);

      help.openHelp('iam.users');

      expect(help.location()).toEqual({ chapterId: 'iam.users', sectionId: null });
    });

    it('openHelp() on an open panel replaces the history instead of extending it', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');
      help.navigate('iam.roles');

      help.openHelp('iam.tenants');

      expect(help.chapterId()).toBe('iam.tenants');
      expect(help.canGoBack()).toBe(false);
    });

    it('navigate() pushes an entry that back() and forward() walk', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');

      help.navigate('iam.roles', 'iam.roles--list');
      expect(help.chapterId()).toBe('iam.roles');
      expect(help.canGoBack()).toBe(true);
      expect(help.canGoForward()).toBe(false);

      help.back();
      expect(help.location()).toEqual({ chapterId: 'iam.users', sectionId: null });
      expect(help.canGoBack()).toBe(false);
      expect(help.canGoForward()).toBe(true);

      help.forward();
      expect(help.location()).toEqual({ chapterId: 'iam.roles', sectionId: 'iam.roles--list' });
      expect(help.canGoForward()).toBe(false);
    });

    it('navigate() after back() discards the entries ahead', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');
      help.navigate('iam.roles');
      help.back();

      help.navigate('iam.tenants');

      expect(help.chapterId()).toBe('iam.tenants');
      expect(help.canGoForward()).toBe(false);
      help.back();
      expect(help.chapterId()).toBe('iam.users');
    });

    it('back() and forward() do nothing at the ends', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');

      help.back();
      help.forward();

      expect(help.chapterId()).toBe('iam.users');
    });

    it('openSearch() starts an empty history, and navigate() then pushes the first entry', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');
      help.navigate('iam.roles');

      help.openSearch();
      expect(help.location()).toBeNull();
      expect(help.canGoBack()).toBe(false);
      expect(help.canGoForward()).toBe(false);

      help.navigate('iam.roles');
      expect(help.chapterId()).toBe('iam.roles');
      expect(help.canGoBack()).toBe(false);
    });

    it('close() clears the history', () => {
      const help = TestBed.inject(ManualHelpService);
      help.openHelp('iam.users');
      help.navigate('iam.roles');

      help.close();

      expect(help.isOpen()).toBe(false);
      expect(help.location()).toBeNull();
      expect(help.canGoBack()).toBe(false);
      expect(help.canGoForward()).toBe(false);
    });
  });
});
