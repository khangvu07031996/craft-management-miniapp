import { formatEmployeeDisplayName } from './employeeDisplayName';
import type { YearSummaryEmployeeRow, YearSummaryReport } from '../types/work.types';

export type YearStorySlideKind =
  | 'intro'
  | 'days'
  | 'quantity'
  | 'peak'
  | 'product'
  | 'overtime'
  | 'rank'
  | 'title'
  | 'thanks'
  | 'recap';

export interface YearStoryTitle {
  title: string;
  seal: string;
  reason: string;
}

export interface YearStorySlide {
  kind: YearStorySlideKind;
  kicker: string;
  title: string;
  body: string;
  stat?: string;
  statLabel?: string;
  palette: string;
}

const formatQty = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

const formatMoney = (amount: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);

export function conferYearTitle(employee: YearSummaryEmployeeRow): YearStoryTitle {
  const ranks = employee.ranks;
  if (employee.workDays <= 0) {
    return {
      title: 'Hành trình vừa bắt đầu',
      seal: 'Khởi đầu',
      reason: 'Năm nay bạn chưa có ngày công. Xưởng vẫn giữ một chỗ cho chương tiếp theo.',
    };
  }
  if (ranks.quantity === 1) {
    return {
      title: 'Bàn Tay Vàng',
      seal: 'Đệ nhất số lượng',
      reason: `Bạn làm nhiều hàng nhất trong ${ranks.workshopSize} người có ngày công.`,
    };
  }
  if (ranks.overtimeQuantity === 1 && employee.overtimeQuantity > 0) {
    return {
      title: 'Chiến Binh Tăng Ca',
      seal: 'Đệ nhất tăng ca',
      reason: `Bạn giữ nhịp tăng ca cao nhất xưởng với ${formatQty(employee.overtimeQuantity)} sản phẩm.`,
    };
  }
  if (ranks.workDays === 1) {
    return {
      title: 'Trụ Cột Xưởng',
      seal: 'Đệ nhất ngày công',
      reason: `Bạn có mặt ${employee.workDays} ngày, nhiều hơn đồng nghiệp trong kỳ này.`,
    };
  }
  if (employee.productTypeCount >= 5) {
    return {
      title: 'Nghệ Nhân Đa Năng',
      seal: 'Nhiều loại hàng',
      reason: `Bạn đã làm ${employee.productTypeCount} loại sản phẩm khác nhau.`,
    };
  }
  if (employee.monthsWorked >= 10) {
    return {
      title: 'Người Giữ Nhịp',
      seal: 'Đều đặn cả năm',
      reason: `Bạn có công ở ${employee.monthsWorked} tháng trong năm.`,
    };
  }
  if ((ranks.quantity || 99) <= 3) {
    return {
      title: 'Thợ Cả',
      seal: `Hạng ${ranks.quantity} số lượng`,
      reason: 'Bạn nằm trong nhóm làm nhiều hàng nhất của xưởng.',
    };
  }
  if (employee.overtimeQuantity >= 20 || employee.overtimeHours >= 20) {
    return {
      title: 'Người Không Tắt Đèn',
      seal: 'Tăng ca bền bỉ',
      reason: 'Những buổi làm thêm của bạn đã đẩy tiến độ cả xưởng.',
    };
  }
  if (employee.workDays >= 20) {
    return {
      title: 'Người Của Xưởng',
      seal: 'Gắn bó ngày công',
      reason: `Bạn đã đi làm ${employee.workDays} ngày trong năm này.`,
    };
  }
  return {
    title: 'Người Thợ Của Năm',
    seal: 'Ghi nhận hành trình',
    reason: 'Mỗi sản phẩm bạn làm đều góp vào câu chuyện của xưởng.',
  };
}

export function buildYearStorySlides(
  report: YearSummaryReport,
  employee: YearSummaryEmployeeRow
): YearStorySlide[] {
  const name = formatEmployeeDisplayName(employee);
  const title = conferYearTitle(employee);
  const yearLabel = report.runningYear ? `năm chạy ${report.year}` : `năm ${report.year}`;
  const workshop = employee.department || 'xưởng';

  const slides: YearStorySlide[] = [
    {
      kind: 'intro',
      kicker: 'Nhìn lại hành trình',
      title: `${name}, đây là ${yearLabel} của bạn`,
      body: `Từ ${report.dateFrom.split('-').reverse().join('/')} đến ${report.dateTo.split('-').reverse().join('/')}, xưởng ghi lại từng ngày bạn đã đi làm.`,
      palette: 'from-[#1b1035] via-[#3b1d6e] to-[#0f172a]',
    },
  ];

  if (employee.workDays > 0) {
    slides.push({
      kind: 'days',
      kicker: 'Ngày công',
      title: 'Bạn đã có mặt',
      stat: String(employee.workDays),
      statLabel: 'ngày làm việc',
      body: `Trong ${employee.monthsWorked} tháng, ${workshop} luôn thấy bạn trên chuyền.`,
      palette: 'from-[#042f2e] via-[#0f766e] to-[#134e4a]',
    });
    slides.push({
      kind: 'quantity',
      kicker: 'Số lượng hàng',
      title: 'Tay bạn đã làm ra',
      stat: formatQty(employee.totalQuantity),
      statLabel: 'sản phẩm',
      body: `Tổng tiền công ${formatMoney(employee.workAmount)}. Mỗi món hàng là một lần bạn giữ chất lượng.`,
      palette: 'from-[#431407] via-[#c2410c] to-[#7c2d12]',
    });
  }

  if (employee.peakMonth) {
    slides.push({
      kind: 'peak',
      kicker: 'Tháng đỉnh',
      title: `Tháng ${employee.peakMonth} là tháng của bạn`,
      stat: formatQty(employee.peakMonthQuantity),
      statLabel: 'sản phẩm trong tháng mạnh nhất',
      body: 'Đó là lúc nhịp làm việc của bạn sáng nhất trong năm.',
      palette: 'from-[#4a044e] via-[#a21caf] to-[#701a75]',
    });
  }

  if (employee.topProductName) {
    slides.push({
      kind: 'product',
      kicker: 'Sản phẩm gắn bó',
      title: employee.topProductName,
      stat: formatQty(employee.topProductQuantity),
      statLabel: employee.topProductCode ? `mã ${employee.topProductCode}` : 'sản phẩm đã làm',
      body: 'Đây là món hàng bạn làm nhiều nhất trong hành trình năm nay.',
      palette: 'from-[#082f49] via-[#0369a1] to-[#0c4a6e]',
    });
  }

  if (employee.overtimeQuantity > 0 || employee.overtimeHours > 0) {
    slides.push({
      kind: 'overtime',
      kicker: 'Tăng ca',
      title: 'Bạn đã ở lại khi xưởng cần',
      stat: formatQty(employee.overtimeQuantity || employee.overtimeHours),
      statLabel: employee.overtimeQuantity > 0 ? 'sản phẩm tăng ca' : 'giờ tăng ca',
      body:
        employee.overtimeHours > 0
          ? `Kèm ${formatQty(employee.overtimeHours)} giờ tăng ca. Cảm ơn vì những buổi làm thêm.`
          : 'Những sản phẩm tăng ca đã giúp đơn hàng kịp tiến độ.',
      palette: 'from-[#451a03] via-[#b45309] to-[#78350f]',
    });
  }

  if (employee.ranks.quantity && employee.ranks.workshopSize > 0) {
    slides.push({
      kind: 'rank',
      kicker: 'Vị trí trong xưởng',
      title: `Hạng ${employee.ranks.quantity} về số lượng`,
      stat: `#${employee.ranks.quantity}`,
      statLabel: `trên ${employee.ranks.workshopSize} người có ngày công`,
      body: employee.ranks.workDays
        ? `Ngày công hạng ${employee.ranks.workDays}. Tiền công hạng ${employee.ranks.workAmount || '—'}.`
        : 'Thứ hạng tính trên những người đã có ngày làm trong kỳ này.',
      palette: 'from-[#1c1917] via-[#a16207] to-[#422006]',
    });
  }

  slides.push({
    kind: 'title',
    kicker: 'Phong tước',
    title: title.title,
    stat: title.seal,
    statLabel: 'danh hiệu năm nay',
    body: title.reason,
    palette: 'from-[#2e1065] via-[#7c3aed] to-[#4c1d95]',
  });

  slides.push({
    kind: 'thanks',
    kicker: 'Lời cảm ơn',
    title: `Cảm ơn ${name}`,
    body: `Cảm ơn bạn đã đi cùng ${workshop} trong ${yearLabel}. Từng mối hàn, từng sản phẩm, từng ngày công đều được xưởng ghi nhớ.`,
    palette: 'from-[#3f1d0d] via-[#9a3412] to-[#1c1917]',
  });

  slides.push({
    kind: 'recap',
    kicker: 'Tấm thẻ năm',
    title: title.title,
    body: `${employee.workDays} ngày · ${formatQty(employee.totalQuantity)} SP · ${formatQty(employee.overtimeQuantity)} TC`,
    palette: 'from-[#020617] via-[#1e1b4b] to-[#0f172a]',
  });

  return slides;
}
