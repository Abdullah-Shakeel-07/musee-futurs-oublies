/*
 * Single import point for the ÉCHO API types. When `src/shared/contracts.ts` lands,
 * change this ONE line:   from './contracts-temp.js'  →  from '../shared/contracts'
 */
export type {
  EchoConfidence,
  EchoIntent,
  EchoMessage,
  EchoRequest,
  EchoResponse,
  EchoSource,
  FakeExhibit,
  FakesRequest,
  FakesResponse,
} from './contracts-temp.js'
