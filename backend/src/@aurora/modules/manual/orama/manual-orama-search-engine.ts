import { Injectable } from '@nestjs/common';
import { create, insertMultiple, search } from '@orama/orama';
import { stemmer as englishStemmer } from '@orama/stemmers/english';
import { stemmer as spanishStemmer } from '@orama/stemmers/spanish';
import {
  ManualSearchEngine,
  type ManualSearchDocument,
  type ManualSearchHit,
} from '../domain/index.js';

const SCHEMA = { id: 'string', title: 'string', text: 'string' } as const;

// Closed grammatical classes only: a broad list also removed domain words such as "valor" or "cuenta".
const SPANISH_FUNCTION_WORDS =
  'el la los las lo un una unos unas al del a ante bajo con contra de desde en entre hacia hasta para por según sin sobre tras y e o u ni pero sino que si como cómo cuando cuándo donde dónde qué quién cuál yo tú él ella nosotros vosotros ellos ellas me te se nos os le les mi mis tu tus su sus este esta estos estas ese esa esos esas aquel aquella es son fue ha han muy'.split(
    ' ',
  );
const ENGLISH_FUNCTION_WORDS =
  'the a an and or but nor of to in on at by for with from into onto about as if than that this these those it its he she they them his her their we you your our my me us i is are was were be been am do does did has have had will would can could not no which who whom what when where'.split(
    ' ',
  );

/** Manual language code -> Orama tokenizer language, stemmer and stop words. A new manual language adds a row. */
const LANGUAGES = {
  es: { language: 'spanish', stemmer: spanishStemmer, stopWords: SPANISH_FUNCTION_WORDS },
  en: { language: 'english', stemmer: englishStemmer, stopWords: ENGLISH_FUNCTION_WORDS },
} as const;

const createDatabase = (lang: keyof typeof LANGUAGES) =>
  create({ schema: SCHEMA, components: { tokenizer: LANGUAGES[lang] } });

type Database = ReturnType<typeof createDatabase>;

const EXCERPT_BEFORE = 70;
const EXCERPT_AFTER = 110;

const isSupported = (lang: string): lang is keyof typeof LANGUAGES => lang in LANGUAGES;

@Injectable()
export class ManualOramaSearchEngine extends ManualSearchEngine {
  // `size` because Orama preallocates `limit` slots: the limit must be the document count.
  private readonly databases = new Map<string, { database: Database; size: number }>();

  async index(lang: string, documents: ManualSearchDocument[]): Promise<void> {
    if (!isSupported(lang)) {
      throw new Error(`The manual search has no stemmer for the language "${lang}"`);
    }
    const database = createDatabase(lang);
    await insertMultiple(database, documents);
    this.databases.set(lang, { database, size: documents.length });
  }

  async search(lang: string, query: string): Promise<ManualSearchHit[]> {
    const entry = this.databases.get(lang);
    if (!entry) return [];
    const { database, size } = entry;

    const { hits } = await search(database, {
      term: query,
      properties: ['title', 'text'],
      boost: { title: 2 },
      limit: Math.max(size, 1),
    });
    const queryTokens = new Set(database.tokenizer.tokenize(query, undefined, 'text'));

    return hits.map((hit) => ({
      id: hit.document.id,
      excerpt: excerptAround(database, hit.document.text, queryTokens),
    }));
  }
}

/** The passage around the first word whose stem is one of the query's; the start of the text if none. */
function excerptAround(database: Database, text: string, queryTokens: Set<string>): string {
  const match = [...text.matchAll(/\S+/g)].find((word) =>
    database.tokenizer.tokenize(word[0], undefined, 'text').some((token) => queryTokens.has(token)),
  );
  const center = match?.index ?? 0;
  const start = Math.max(0, center - EXCERPT_BEFORE);
  const end = Math.min(text.length, center + EXCERPT_AFTER);

  return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
}
