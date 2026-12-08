import { DialogueChannel, RequestDialogueMessage, RequestItem } from '../types';

export function getMessageChannel(m: Partial<RequestDialogueMessage>): DialogueChannel {
  if (m.channel === 'admin_customer' || m.channel === 'admin_craftsman') {
    return m.channel;
  }
  return 'shared';
}

export function parseDialogueMessages(raw: unknown): RequestDialogueMessage[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((m) => m && typeof m === 'object' && typeof m.text === 'string' && m.text.trim())
      .map((m, idx) => {
        const channel = getMessageChannel(m as Partial<RequestDialogueMessage>);
        return {
          id: String(m.id || `dlg_${m.ts || Date.now()}_${idx}`),
          sender:
            m.sender === 'customer' || m.sender === 'craftsman' || m.sender === 'admin' || m.sender === 'bot'
              ? m.sender
              : 'craftsman',
          senderName: String(m.senderName || '').trim() || 'مشارك',
          text: String(m.text).trim(),
          ts: typeof m.ts === 'number' && !Number.isNaN(m.ts) ? m.ts : Date.now(),
          ...(channel !== 'shared' ? { channel } : {})
        };
      })
      .sort((a, b) => a.ts - b.ts);
  }
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      return parseDialogueMessages(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

export function serializeDialogueMessages(messages?: RequestDialogueMessage[]): string {
  const clean = parseDialogueMessages(messages);
  if (clean.length === 0) return '[]';
  const trimmed = clean.slice(-60);
  let json = JSON.stringify(trimmed);
  while (json.length > 19000 && trimmed.length > 1) {
    trimmed.shift();
    json = JSON.stringify(trimmed);
  }
  return json.length <= 19800 ? json : '[]';
}

export function mergeDialogueMessages(
  a?: RequestDialogueMessage[] | null,
  b?: RequestDialogueMessage[] | null
): RequestDialogueMessage[] {
  const listA = parseDialogueMessages(a);
  const listB = parseDialogueMessages(b);
  const byId = new Map<string, RequestDialogueMessage>();
  for (const m of listA) byId.set(m.id, m);
  for (const m of listB) byId.set(m.id, m);
  return Array.from(byId.values()).sort((x, y) => x.ts - y.ts);
}

export type ConnectionAgreementState = 'agreed' | 'disagreed' | 'negotiating';

export function isConnectedCustomerCraftsmanRequest(
  req: RequestItem,
  revealedSet?: Set<string>
): boolean {
  if (!req) return false;
  if (String(req.revealedByCraftsmanName || '').trim()) return true;
  if (String(req.agreedByCraftsmanName || '').trim()) return true;
  if (req.isAgreed) return true;
  if (String(req.cancellationReason || '').trim()) return true;
  if (req.status === 'in_progress' || req.status === 'completed') return true;
  if (Array.isArray(req.dialogueMessages) && req.dialogueMessages.length > 0) return true;
  if (revealedSet && revealedSet.has(req.id)) return true;
  return false;
}

export function getConnectionAgreementState(req: RequestItem): ConnectionAgreementState {
  const isAgreed = Boolean(
    req.isAgreed ||
      String(req.agreedByCraftsmanName || '').trim() ||
      req.status === 'in_progress' ||
      req.status === 'completed'
  );
  if (isAgreed) return 'agreed';
  if (String(req.cancellationReason || '').trim()) return 'disagreed';
  return 'negotiating';
}
