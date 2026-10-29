import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  ManualIndexChapter as GeneratedManualIndexChapter,
  ManualChapter,
  ManualSearchResult,
  ManualSection,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

/** One step of a guided tour, already translated (`ManualTourStep` of the backend). */
export interface ManualTourStep {
  target: string;
  title: string;
  text: string;
}

/** Guided tour of a chapter; `id` is the chapter id (`ManualTour` of the backend). */
export interface ManualTour {
  id: string;
  steps: ManualTourStep[];
}

/**
 * Index entry with its tour. Declared here until the generated `aurora.types.ts` carries
 * `ManualIndexChapter.tour`; the intersection stays valid after that regeneration.
 */
export type ManualIndexChapter = GeneratedManualIndexChapter & { tour?: ManualTour | null };

export type { ManualChapter, ManualSearchResult, ManualSection };

/**
 * The text before a chapter's first H2. The compile gives it the id `<chapter>.intro` and the
 * chapter's own title, so the reader shows it with no heading and leaves it out of the contents.
 */
export const isIntroSection = (
  chapter: Pick<ManualChapter, 'id'>,
  section: Pick<ManualSection, 'id'>,
): boolean => section.id === `${chapter.id}.intro`;

export const manualIndexQuery: TypedDocumentNode<
  { manualIndex: ManualIndexChapter[] },
  { lang: string }
> = gql`
  query ManualIndex($lang: String!) {
    manualIndex(lang: $lang) {
      id
      title
      route
      tour {
        id
        steps {
          target
          title
          text
        }
      }
    }
  }
`;

export const manualSearchQuery: TypedDocumentNode<
  { manualSearch: ManualSearchResult[] },
  { lang: string; query: string }
> = gql`
  query ManualSearch($lang: String!, $query: String!) {
    manualSearch(lang: $lang, query: $query) {
      id
      chapterId
      title
      route
      excerpt
    }
  }
`;

export const manualReportSearchNoClickMutation: TypedDocumentNode<
  { manualReportSearchNoClick: boolean },
  { lang: string; query: string }
> = gql`
  mutation ManualReportSearchNoClick($lang: String!, $query: String!) {
    manualReportSearchNoClick(lang: $lang, query: $query)
  }
`;

export const manualChapterQuery: TypedDocumentNode<
  { manualChapter: ManualChapter },
  { lang: string; id: string }
> = gql`
  query ManualChapter($lang: String!, $id: String!) {
    manualChapter(lang: $lang, id: $id) {
      id
      title
      sections {
        id
        title
        html
      }
    }
  }
`;
