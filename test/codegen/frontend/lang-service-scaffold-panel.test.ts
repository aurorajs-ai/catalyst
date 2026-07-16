/**
 * Increment 3, point 3b of the i18n translations UI (design.md D4): the
 * scaffold `LangService` (`src/templates/frontend/application/src/@aurora/modules/lang/lang.service.ts`)
 * — a plain `.ts` file copied verbatim into freshly-generated projects, NOT
 * an `.eta` codegen template — must expose the `panel` computed the
 * translations cell (`langService.panel()`) depends on, 1:1 with the real
 * consumer (`aurora-catalyst/frontend/src/@aurora/modules/lang/lang.service.ts`).
 * Without it, a freshly-generated project would not compile the cell.
 *
 * This is a compile-check on the scaffold's ACTUAL file content (read from
 * disk, never re-typed by hand in the test) — design.md D5 requires a real
 * typecheck, not a substring search for "panel". Two checks:
 *   1. The scaffold compiles standalone against its own import boundaries
 *      (`@angular/core`, `apollo-angular`, `rxjs`, `environments/environment`,
 *      `@src/src/app/aurora.types`, its sibling `../session` and
 *      `./lang.graphql`).
 *   2. A snippet using the scaffold EXACTLY like the translations cell does
 *      (`inject(LangService).panel()`, then reading `.iso6392` per entry)
 *      typechecks against the scaffold, proving the shape the cell needs is
 *      actually there — without hand-duplicating the cell's own template.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Project, ts } from 'ts-morph';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const SCAFFOLD_PATH = join(
  TEST_DIR,
  '../../../src/templates/frontend/application/src/@aurora/modules/lang/lang.service.ts',
);

const ANGULAR_CORE_STUB = `
declare module '@angular/core' {
  export declare function Service(config?: Record<string, unknown>): ClassDecorator;
  export declare function inject<T>(token: abstract new (...args: any[]) => T): T;
  export interface Signal<T> { (): T; }
  export interface WritableSignal<T> extends Signal<T> {
    set(value: T): void;
    asReadonly(): Signal<T>;
  }
  export declare function signal<T>(initialValue: T): WritableSignal<T>;
  export declare function computed<T>(fn: () => T): Signal<T>;
}
`;
const RXJS_STUB = `
declare module 'rxjs' {
  export interface Observable<T> {
    readonly __witness?: T;
  }
  export declare function firstValueFrom<T>(source: Observable<T>): Promise<T>;
}
`;
const APOLLO_ANGULAR_STUB = `
declare module 'apollo-angular' {
  import type { Observable } from 'rxjs';
  export declare class Apollo {
    query<T>(options: Record<string, unknown>): Observable<{ data?: T }>;
  }
}
`;
const ENVIRONMENT_STUB = `
declare module 'environments/environment' {
  export declare const environment: { lang: { base: string; fallback: string; langs: string[] } };
}
`;
const AURORA_TYPES_STUB = `
declare module '@src/src/app/aurora.types' {
  export interface CoreLang {
    id: string;
    iso6392: string;
    name: string;
    isActive: boolean;
    sort?: number | null;
  }
}
`;
const SESSION_STUB = `
import type { CoreLang } from '@src/src/app/aurora.types';
interface AuroraSession {
  langs: CoreLang[];
  langsCachedAt: number;
}
export declare class SessionService {
  get<K extends keyof AuroraSession>(key: K): AuroraSession[K] | undefined;
  set<K extends keyof AuroraSession>(key: K, value: AuroraSession[K]): void;
}
`;
const LANG_GRAPHQL_STUB = `import type { DocumentNode } from 'graphql-stub';
export declare const coreGetLangsQuery: DocumentNode;
`;
const GRAPHQL_DOCUMENT_NODE_STUB = `
declare module 'graphql-stub' {
  export interface DocumentNode {}
}
`;

function buildProject(): Project {
  const project = new Project({
    compilerOptions: {
      esModuleInterop: true,
      experimentalDecorators: true,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
    },
    useInMemoryFileSystem: true,
  });

  project.createSourceFile(
    '/ambient.d.ts',
    [ANGULAR_CORE_STUB, APOLLO_ANGULAR_STUB, RXJS_STUB, ENVIRONMENT_STUB, AURORA_TYPES_STUB, GRAPHQL_DOCUMENT_NODE_STUB].join('\n'),
  );
  project.createSourceFile('/session.ts', SESSION_STUB);
  project.createSourceFile('/lang.graphql.ts', LANG_GRAPHQL_STUB);

  return project;
}

describe('frontend scaffold — LangService.panel (increment 3, point 3b)', () => {
  const scaffoldSource = readFileSync(SCAFFOLD_PATH, 'utf8').replace("from '../session'", "from './session'");

  it('the scaffold compiles standalone and exposes panel + active', () => {
    const project = buildProject();
    const scaffoldFile = project.createSourceFile('/lang.service.ts', scaffoldSource);

    const diagnostics = project
      .getPreEmitDiagnostics()
      .map((d) => d.compilerObject)
      .filter((d) => d.file?.fileName === scaffoldFile.getFilePath());

    expect(diagnostics, diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('\n')).to.have.lengthOf(0);
    expect(scaffoldSource).to.include('readonly panel');
    expect(scaffoldSource).to.include("import { environment } from 'environments/environment';");
    expect(scaffoldSource).to.include('readonly active');
  });

  it('a consumer using it exactly like the translations cell (inject + panel() + iso6392) typechecks', () => {
    const project = buildProject();
    project.createSourceFile('/lang.service.ts', scaffoldSource);
    const consumerFile = project.createSourceFile(
      '/consumer.ts',
      `
        import { inject } from '@angular/core';
        import { LangService } from './lang.service';

        const langService = inject(LangService);
        for (const lang of langService.panel()) {
          const code: string = lang.iso6392;
          console.log(code);
        }
      `,
    );

    const diagnostics = project
      .getPreEmitDiagnostics()
      .map((d) => d.compilerObject)
      .filter((d) => d.file?.fileName === consumerFile.getFilePath());

    expect(diagnostics, diagnostics.map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('\n')).to.have.lengthOf(0);
  });
});
