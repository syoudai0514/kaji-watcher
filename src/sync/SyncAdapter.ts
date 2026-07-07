import type { Answer, PartnerId } from '../types';

/**
 * 夫婦間同期の抽象化(フェーズ0 §9)。
 * 状態そのものではなく追記型のドメインイベントを同期単位にする。
 * 個人特定情報(氏名・メール等)はイベントに一切含めない。
 */
export type ShareCode = string;
export type Cursor = number;

export type DomainEvent =
  | { type: 'ANSWERED'; partner: PartnerId; answer: Answer; at: number }
  | { type: 'SESSION_COMPLETED'; partner: PartnerId; at: number }
  | { type: 'STAMP_SENT'; from: PartnerId; taskId: string; stampId: string; at: number } // フェーズ2
  | { type: 'CLAIM_DECIDED'; taskId: string; decision: 'A' | 'B' | 'outsource' | 'drop'; at: number }; // フェーズ2

export interface SyncAdapter {
  createHousehold(): Promise<ShareCode>;
  join(code: ShareCode): Promise<void>;
  push(events: DomainEvent[]): Promise<void>;
  pull(since: Cursor): Promise<{ events: DomainEvent[]; cursor: Cursor }>;
}

/**
 * フェーズ1: 1台交互モード用のアダプタ。
 * 同期は発生しない(両者の回答が同一端末のストアに載る)。
 * フェーズ2で実トランスポートを持つアダプタに差し替える。
 */
export class NullSyncAdapter implements SyncAdapter {
  async createHousehold(): Promise<ShareCode> {
    return 'LOCAL';
  }
  async join(): Promise<void> {}
  async push(): Promise<void> {}
  async pull(since: Cursor): Promise<{ events: DomainEvent[]; cursor: Cursor }> {
    return { events: [], cursor: since };
  }
}
