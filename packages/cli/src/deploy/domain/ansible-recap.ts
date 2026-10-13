export interface FailedTask {
  /** The `fatal:` line of the task, as ansible printed it (secret-bearing tasks are censored by no_log). */
  message: string;
  name: string;
}

export interface AnsibleRecap {
  changed: number;
  changedTasks: string[];
  failed: number;
  failedTasks: FailedTask[];
  unreachable: number;
}

const TASK_HEADER = /^(?:TASK|RUNNING HANDLER) \[(.+)\] \*+$/;
const RECAP_LINE = /^\S+\s*:\s+ok=\d+\s+changed=(\d+)\s+unreachable=(\d+)\s+failed=(\d+)/m;

/**
 * Reads the default-callback output of `ansible-playbook` (no colour, ok and
 * skipped tasks hidden or not): the counts of the `PLAY RECAP` and the names of
 * the changed and failed tasks. Returns `undefined` when there is no recap,
 * which means ansible never got to run the play (syntax error, lock held).
 */
export function parseAnsibleRecap(output: string): AnsibleRecap | undefined {
  const counts = RECAP_LINE.exec(output);
  if (!counts) {
    return undefined;
  }

  const changedTasks = new Set<string>();
  const failedTasks: FailedTask[] = [];
  let current: string | undefined;

  for (const line of output.split('\n')) {
    const header = TASK_HEADER.exec(line);
    if (header) {
      current = header[1];
    } else if (current !== undefined && line.startsWith('changed: [')) {
      changedTasks.add(current);
    } else if (current !== undefined && line.startsWith('fatal: [')) {
      failedTasks.push({ message: line, name: current });
    }
  }

  return {
    changed: Number(counts[1]),
    changedTasks: [...changedTasks],
    failed: Number(counts[3]),
    failedTasks,
    unreachable: Number(counts[2]),
  };
}

/**
 * Ansible prefixes the tasks of a role with `role : `. The role is the area of
 * the server layer the task belongs to.
 */
export function splitTaskName(name: string): {
  area: string;
  description: string;
} {
  const separator = ' : ';
  const index = name.indexOf(separator);

  if (index === -1) {
    return { area: 'playbook', description: name };
  }

  return {
    area: name.slice(0, index),
    description: name.slice(index + separator.length),
  };
}
