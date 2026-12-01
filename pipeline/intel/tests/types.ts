/** Assertion callback shared by `npm test` (pipeline/selftest.ts) and the focused runner (tests/run.ts). */
export type Check = (name: string, cond: boolean, detail?: string) => void;

/** Every suite module (pipeline/intel/tests/<suite>.ts) exports this. */
export type SuiteRun = (check: Check) => Promise<void> | void;
