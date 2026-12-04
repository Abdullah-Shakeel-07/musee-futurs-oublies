/*
 * Single import point for the story content. When `src/shared/narrative.ts` lands,
 * change this ONE line:   from './narrative-temp'  →  from '../shared/narrative'
 */
export { FRAGMENTS, HINTS } from './narrative-temp'
export type { NarrativeFragment, FragmentStage, PuzzleHints } from './narrative-temp'
