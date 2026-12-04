/*
 * Single import point for the story content. When `src/shared/narrative.ts` lands,
 * change this ONE line:   from './narrative-temp'  →  from '../shared/narrative'
 */
export { FRAGMENTS, HINTS, ARCHIVE_PUZZLE, REVELATION } from './narrative-temp'
export type { ArchiveAnswer, NarrativeFragment, FragmentStage, PuzzleHints } from './narrative-temp'
