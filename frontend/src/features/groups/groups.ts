import { api, isApiError, newIdempotencyKey, type Schemas } from '@/api';

export const MAX_MEMBERS_DEFAULT = 10;
export const GROUP_NAME_ERROR = 'Tên nhóm không hợp lệ: 3–50 ký tự.';

export const GROUP_MSG = {
  offline: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
  noPermission: 'Bạn không có quyền thực hiện thao tác này.',
  invalidCode: 'Mã mời không tồn tại, đã hết hạn hoặc đã bị thu hồi.',
  leaderMustTransfer: 'Bạn là trưởng nhóm. Hãy chuyển quyền cho một thành viên khác trước khi rời nhóm.',
  generic: 'Không thể thực hiện thao tác. Vui lòng thử lại.',
  saved: 'Đã lưu thay đổi.',
  alreadyInGroup: (name: string) =>
    `Bạn đang là thành viên của nhóm ${name}. Vui lòng rời nhóm hiện tại trước khi tham gia hoặc tạo nhóm mới.`,
  full: (n: number) => `Nhóm đã đạt số thành viên tối đa (${n} người).`,
} as const;

/** Mã mời dùng 8 ký tự, bỏ 0, O, 1, I (BR06). */
const CODE_ALPHABET = /^[A-HJ-NP-Z2-9]{8}$/;

export function normalizeInviteCode(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

export function isValidInviteCode(raw: string): boolean {
  return CODE_ALPHABET.test(normalizeInviteCode(raw));
}

/** Hiển thị mã dạng `A7K9 2MXQ`. */
export function formatInviteCode(code: string): string {
  const c = normalizeInviteCode(code);
  return c.length === 8 ? `${c.slice(0, 4)} ${c.slice(4)}` : c;
}

/** Lấy mã từ nội dung QR: mã trần hoặc liên kết `.../join/{code}`. */
export function parseInviteQr(data: string): string | null {
  const text = data.trim();
  const match = text.match(/\/join\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/);
  const candidate = normalizeInviteCode(match ? match[1] : text);
  return CODE_ALPHABET.test(candidate) ? candidate : null;
}

export function validateGroupName(name: string): string | null {
  const length = name.trim().length;
  return length >= 3 && length <= 50 ? null : GROUP_NAME_ERROR;
}

export function formatRemaining(expiresAt: string, now = Date.now()): string | null {
  const ms = new Date(expiresAt).getTime() - now;
  if (!(ms > 0)) return null;
  const minutes = Math.floor(ms / 60000);
  return `Còn ${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

export function formatExpiry(expiresAt: string): string {
  const d = new Date(expiresAt);
  const p = (n: number) => String(n).padStart(2, '0');
  return `Hết hạn lúc ${p(d.getHours())}:${p(d.getMinutes())}, ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function formatActivityDate(value: string): string {
  const d = new Date(value);
  const p = (n: number) => String(n).padStart(2, '0');
  return Number.isNaN(d.getTime()) ? '' : `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Nội dung hoạt động theo loại sự kiện backend trả; loại lạ thì không hiển thị. */
export function describeActivity(a: Schemas['Activity']): string | null {
  const who = a.actorName ?? 'Một thành viên';
  const p = (a.payload ?? {}) as Record<string, unknown>;
  const title = typeof p.name === 'string' ? p.name : typeof p.title === 'string' ? p.title : null;
  switch (a.kind) {
    case 'space.created':
    case 'group.created':
      return `${who} tạo nhóm`;
    case 'member.joined':
    case 'space.member_joined':
      return `${who} tham gia nhóm`;
    case 'member.left':
    case 'space.member_left':
      return `${who} rời nhóm`;
    case 'space.updated':
      return `${who} cập nhật thông tin nhóm`;
    case 'shopping.list.created':
    case 'shopping_list.created':
      return title ? `${who} tạo danh sách “${title}”` : `${who} tạo danh sách mua sắm`;
    case 'shopping.purchased':
      return `${who} đánh dấu đã mua`;
    case 'lot.created':
      return `${who} thêm thực phẩm vào tủ lạnh`;
    case 'recipe.created':
      return title ? `${who} thêm công thức “${title}”` : `${who} thêm công thức`;
    case 'meal.cooked':
      return `${who} xác nhận đã nấu`;
    default:
      return null;
  }
}

export type GroupErrorKind = 'offline' | 'forbidden' | 'invalidCode' | 'alreadyInGroup' | 'full' | 'leaderMustTransfer' | 'rateLimited' | 'conflict' | 'other';

/** Backend dùng chung mã 4004 cho các lỗi quy tắc nên phân loại theo nội dung câu trả về. */
export function classifyGroupError(error: unknown): GroupErrorKind {
  if (!isApiError(error)) return 'other';
  if (error.isOffline) return 'offline';
  if (error.status === 403) return 'forbidden';
  if (error.status === 429) return 'rateLimited';
  if (error.status === 409) return 'conflict';
  const m = error.message;
  if (/Mã mời/i.test(m)) return 'invalidCode';
  if (/đã tham gia một nhóm/i.test(m)) return 'alreadyInGroup';
  if (/đủ thành viên/i.test(m)) return 'full';
  if (/chuyển quyền trưởng nhóm/i.test(m)) return 'leaderMustTransfer';
  return 'other';
}

export function groupErrorMessage(error: unknown, ctx: { currentGroupName?: string; maxMembers?: number } = {}): string {
  switch (classifyGroupError(error)) {
    case 'offline': return GROUP_MSG.offline;
    case 'forbidden': return GROUP_MSG.noPermission;
    case 'invalidCode': return GROUP_MSG.invalidCode;
    case 'alreadyInGroup': return GROUP_MSG.alreadyInGroup(ctx.currentGroupName ?? 'hiện tại');
    case 'full': return GROUP_MSG.full(ctx.maxMembers ?? MAX_MEMBERS_DEFAULT);
    case 'leaderMustTransfer': return GROUP_MSG.leaderMustTransfer;
    case 'rateLimited': return 'Bạn đã thử quá nhiều lần. Vui lòng thử lại sau.';
    default: return GROUP_MSG.generic;
  }
}

export async function createGroup(input: Schemas['SpaceInput']): Promise<{ id: string; name: string }> {
  return (await api.request<{ id: string; name: string }>({ method: 'POST', path: '/spaces', body: input, idempotencyKey: newIdempotencyKey() })).data;
}

export async function getSpaceDetail(spaceId: string): Promise<Schemas['SpaceDetail']> {
  return (await api.get<Schemas['SpaceDetail']>(`/spaces/${spaceId}`)).data;
}

export async function getInvite(spaceId: string): Promise<Schemas['InviteState']> {
  return (await api.get<Schemas['InviteState']>(`/spaces/${spaceId}/invites/current`)).data;
}

export async function createInvite(spaceId: string): Promise<{ code: string; expiresAt: string; link: string }> {
  return (await api.request<{ code: string; expiresAt: string; link: string }>({ method: 'POST', path: `/spaces/${spaceId}/invites`, idempotencyKey: newIdempotencyKey() })).data;
}

export async function revokeInvite(spaceId: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/spaces/${spaceId}/invites/current`, idempotencyKey: newIdempotencyKey() });
}

export async function previewJoin(code: string): Promise<Schemas['JoinResult']> {
  return (await api.request<Schemas['JoinResult']>({ method: 'POST', path: '/spaces/join', body: { code: normalizeInviteCode(code), dryRun: true } })).data;
}

export async function joinGroup(code: string): Promise<Schemas['JoinResult']> {
  return (await api.request<Schemas['JoinResult']>({ method: 'POST', path: '/spaces/join', body: { code: normalizeInviteCode(code), dryRun: false }, idempotencyKey: newIdempotencyKey() })).data;
}

export async function removeMember(spaceId: string, userId: string): Promise<void> {
  await api.request({ method: 'DELETE', path: `/spaces/${spaceId}/members/${userId}`, idempotencyKey: newIdempotencyKey() });
}

export async function transferLeader(spaceId: string, userId: string): Promise<void> {
  await api.request({ method: 'POST', path: `/spaces/${spaceId}/leader-transfer`, body: { userId }, idempotencyKey: newIdempotencyKey() });
}

export async function leaveGroup(spaceId: string): Promise<void> {
  await api.request({ method: 'POST', path: `/spaces/${spaceId}/leave`, idempotencyKey: newIdempotencyKey() });
}
