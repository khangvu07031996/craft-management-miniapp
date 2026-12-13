const GENERIC_NAMES = new Set(['user', 'admin', 'test', 'member']);

const tokens = (value?: string): string[] =>
  (value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

const usableName = (value?: string): string => {
  const parts = tokens(value);
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    if (!GENERIC_NAMES.has(parts[i].toLowerCase())) {
      return parts[i];
    }
  }
  return '';
};

export const cuaGivenName = (firstName?: string, lastName?: string): string =>
  usableName(lastName) || usableName(firstName);

export const cuaDayPart = (now: Date = new Date()): 'sáng' | 'chiều' | 'tối' => {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Asia/Ho_Chi_Minh',
    }).format(now)
  ) % 24;
  if (hour >= 5 && hour < 12) return 'sáng';
  if (hour >= 12 && hour < 18) return 'chiều';
  return 'tối';
};

export const cuaGreeting = (firstName?: string, lastName?: string, now: Date = new Date()): string => {
  const name = cuaGivenName(firstName, lastName);
  const bac = name ? `bác ${name}` : 'bác';
  return [
    `Cháu Cua chào buổi ${cuaDayPart(now)} ${bac} ạ.`,
    '',
    'Cháu giúp bác mấy việc này:',
    '• Tạo sản phẩm bằng 1 tin nhắn',
    '• Tạo tiếp cùng mẫu: gửi tên và số lượng',
    '• Xem sản phẩm: /sp 260502D',
    '• Xem lại hướng dẫn lúc nào cũng được: /help',
    '',
    'Một cỡ:',
    'Quây cây 2028 vuông A khó 12 100 43 khách ngoài',
    '',
    'Nhiều cỡ, giá và số mối dùng chung:',
    'Quây cây 2028 vuông A D khó 12 100 43 nội bộ',
    '',
    'Nếu một cỡ khác, gửi thêm:',
    'A 15 80',
    '',
    '• Quây cây 2028: tên sản phẩm',
    '• vuông: hình dáng',
    '• A D: cỡ',
    '• khó: độ khó',
    '• 12: giá mối dùng chung',
    '• 100: số lượng',
    '• 43: số mối/SP dùng chung',
    '• khách ngoài hoặc nội bộ: loại hàng lúc xuất',
    '• A 15 80: chỉ cỡ A đổi thành giá 15, 80 mối',
    '',
    '12 100 43 là giá, số lượng, số mối.',
    'Bác gõ ok để cháu tạo, hủy để bỏ.',
    'Sau khi tạo xong, bác gửi tên và số lượng để cháu tạo tiếp cùng mẫu. Nếu trùng tên cũ, cháu sẽ báo trước ạ.',
  ].join('\n');
};
