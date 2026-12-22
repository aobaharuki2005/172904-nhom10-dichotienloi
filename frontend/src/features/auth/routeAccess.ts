/** Ai được vào màn nào (BR23: quản trị viên tách biệt khỏi màn người dùng). Mọi tệp trong `src/app` phải có mặt đúng một lần (có test kiểm). */
export const PUBLIC_ROUTES = ['index', 'login', 'register', 'forgot-password', 'reset-password', 'verify'] as const;

/** Cả người dùng và quản trị viên (UC04, UC03 · B). */
export const SHARED_ROUTES = ['change-password', 'profile', 'settings'] as const;

/** Chỉ người dùng thường: các tab, nhóm, mua sắm, tủ lạnh, công thức, lịch, thống kê, hộp thư. */
export const USER_ROUTES = [
  '(app)',
  'inbox',
  'group',
  'group-create',
  'group-invite',
  'group-join',
  'group-join-confirm',
  'group-scan',
  'cook',
  'expiring',
  'lot-edit',
  'meal-edit',
  'pantry-add',
  'pantry-food',
  'recipe-detail',
  'recipe-form',
  'recipe-suggestions',
  'recipe-chat',
  'ai-recommendation',
  'search',
  'shopping-copy',
  'shopping-from-plan',
  'shopping-history-detail',
  'shopping-item-add',
  'shopping-list',
  'statistics',
  'stock-items',
] as const;

/** Chỉ quản trị viên: trang Quản trị riêng (UC23–UC25), không có thanh tab. */
export const ADMIN_ROUTES = ['admin'] as const;
