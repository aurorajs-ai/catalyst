import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { ProgressUploaderService, UPLOAD_STATUS } from './progress-uploader.service';

const file = (name: string) => new File(['x'], name);

describe('ProgressUploaderService', () => {
  let service: ProgressUploaderService;

  beforeEach(() => {
    service = TestBed.inject(ProgressUploaderService);
  });

  it('shows only the new batch when the previous one has fully settled', () => {
    service.uploadFiles([file('a.pdf'), file('b.pdf')], () => of(1)).subscribe();
    service.uploadFiles([file('c.pdf')], () => of(1)).subscribe();

    expect(service.uploads().map((item) => item.fileName)).toEqual(['c.pdf']);
  });

  it('keeps an in-flight batch when a new one starts', () => {
    const inFlight = new Subject<number>();
    service.uploadFiles([file('a.pdf')], () => inFlight).subscribe();
    service.uploadFiles([file('b.pdf')], () => of(1)).subscribe();

    expect(service.uploads().map((item) => item.fileName)).toEqual(['a.pdf', 'b.pdf']);
    expect(service.uploads()[0].status).toBe(UPLOAD_STATUS.UPLOADING);
  });

  it('does not stop the others when a file fails and ends it as ERROR with its message', () => {
    let results: unknown[] = [];
    service
      .uploadFiles([file('ok.pdf'), file('bad.pdf'), file('ok2.pdf')], (f) =>
        f.name === 'bad.pdf' ? throwError(() => new Error('Storage unavailable')) : of(f.name),
      )
      .subscribe((r) => (results = r));

    expect(results).toEqual(['ok.pdf', null, 'ok2.pdf']);
    expect(service.uploads().map((item) => item.status)).toEqual([
      UPLOAD_STATUS.COMPLETED,
      UPLOAD_STATUS.ERROR,
      UPLOAD_STATUS.COMPLETED,
    ]);
    expect(service.uploads()[1].error).toBe('Storage unavailable');
  });
});
