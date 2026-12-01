/**
 * CLI commands — Quality control (reserved).
 * Registered by pipeline/intel/cli.ts. The owning feature adds its commands here:
 *   Reserved. QC keeps its existing `it qc <id>` command in pipeline/cli.ts; story/retention/visual/packaging categories are added inside pipeline/qc.ts.
 * Wrap every action in `run` from ../run so errors print cleanly and set the exit code.
 */
import type {Command} from 'commander';

/** Register this module's commands on the `it` program. */
export function register(program: Command): void {}
