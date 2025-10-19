type SerfInvoker = (params: { tag: string; payload?: Record<string, unknown> }) => Promise<void> | void

declare global {
  // eslint-disable-next-line no-var
  var __mcpSerf: SerfInvoker | undefined;
  // eslint-disable-next-line no-var
  var serf: { invoke?: SerfInvoker } | undefined;
}

export async function runSerf(tag: string, payload: Record<string, unknown> = {}): Promise<void> {
  const invoker: SerfInvoker | undefined =
    globalThis.__mcpSerf || globalThis.serf?.invoke;

  if (!invoker) {
    return;
  }

  await invoker({ tag, payload });
}

export {};
