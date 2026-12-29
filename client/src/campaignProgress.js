// Where a campaign stands in its five steps, and what the Executive should do next.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { API_CHANGED_EVENT } from './api/client.js';
import { useApiResource } from './components/AsyncState.jsx';
import { formatCalendarDate } from './components/format.js';
import { executiveRoutes, publicRoutes } from './routes.js';

function setupIsUsable(setup) {
  return Boolean(
    setup.interviewDate &&
    setup.interviewWindow &&
    setup.roomIds.length &&
    setup.interviewers.some(
      (person) => person.positionIds.length && person.availability.length,
    ),
  );
}

function stepsFor(campaign, setup, schedule, summary) {
  const published = campaign.status === 'Published';
  const usable = setupIsUsable(setup);
  const confirmed = schedule?.status === 'Confirmed';
  const total = summary.totalApplications;
  const reviewed = summary.reviewedApplications;
  const invalid = summary.conflict + summary.unassigned;

  let scheduleStep = { state: 'todo', detail: 'Chưa có lịch nháp' };
  if (confirmed) scheduleStep = { state: 'done', detail: 'Đã xác nhận' };
  else if (schedule && invalid)
    scheduleStep = { state: 'warning', detail: `${invalid} lượt cần xử lý` };
  else if (schedule)
    scheduleStep = { state: 'todo', detail: 'Bản nháp hợp lệ' };

  return {
    campaign: published
      ? {
          state: 'done',
          detail: summary.applicationsClosed
            ? 'Đã đóng nhận đơn'
            : 'Đã công bố',
        }
      : { state: 'todo', detail: 'Bản nháp' },
    setup: usable
      ? { state: 'done', detail: `${setup.roomIds.length} phòng đã chọn` }
      : { state: 'todo', detail: 'Chưa đủ thông tin' },
    review: total
      ? {
          state: reviewed === total ? 'done' : 'todo',
          detail: `${reviewed}/${total} đơn đã xét`,
        }
      : { state: 'todo', detail: 'Chưa có đơn' },
    schedule: scheduleStep,
    results: {
      state: 'todo',
      detail: confirmed ? 'Sẵn sàng ghi kết quả' : 'Chờ xác nhận lịch',
    },
  };
}

function nextFor(campaign, setup, schedule, summary) {
  const { id } = campaign;
  const pending = summary.totalApplications - summary.reviewedApplications;
  const invalid = summary.conflict + summary.unassigned;

  if (schedule?.status === 'Confirmed')
    return {
      step: 'results',
      title: 'Ghi và công bố kết quả',
      text: 'Lịch đã xác nhận. Người phỏng vấn gửi đánh giá, sau đó bạn ghi Pass hoặc Fail cho từng đơn rồi công bố.',
      to: executiveRoutes.results(id),
      action: 'Mở kết quả',
    };
  if (!setupIsUsable(setup))
    return {
      step: 'setup',
      title: 'Hoàn tất thiết lập phỏng vấn',
      text: 'Cần ngày, khung giờ, ít nhất một phòng và một người phỏng vấn có vị trí và giờ rảnh.',
      to: executiveRoutes.interviewSetup(id),
      action: 'Mở thiết lập',
    };
  if (campaign.status !== 'Published')
    return {
      step: 'campaign',
      title: 'Công bố chiến dịch để nhận đơn',
      text: 'Chiến dịch còn là bản nháp nên ứng viên chưa nhìn thấy.',
      to: executiveRoutes.campaign(id),
      action: 'Mở chiến dịch',
    };
  if (!summary.totalApplications)
    return {
      step: 'review',
      title: 'Chờ ứng viên nộp đơn',
      text: `Chưa có đơn nào. Đơn sẽ hiện ở bước Duyệt đơn khi ứng viên nộp. Ngày đóng đơn: ${formatCalendarDate(campaign.closesOn)}.`,
      to: publicRoutes.campaign(id),
      action: 'Xem trang ứng viên thấy',
    };
  if (pending)
    return {
      step: 'review',
      title: `Duyệt ${pending} đơn đang chờ`,
      text: 'Chỉ đơn Shortlisted mới được xếp lịch phỏng vấn.',
      to: executiveRoutes.review(id),
      action: 'Duyệt đơn',
    };
  if (!schedule)
    return {
      step: 'schedule',
      title: 'Tạo lịch nháp',
      text: `${summary.shortlistedApplications} đơn Shortlisted đang chờ được xếp giờ, người phỏng vấn và phòng.`,
      to: executiveRoutes.schedule(id),
      action: 'Mở xếp lịch',
    };
  if (invalid)
    return {
      step: 'schedule',
      title: `Xử lý ${invalid} lượt phỏng vấn chưa hợp lệ`,
      text: 'Mỗi lượt có ghi lý do. Đổi giờ, người phỏng vấn hoặc phòng rồi lưu để kiểm tra lại.',
      to: executiveRoutes.schedule(id),
      action: 'Mở xếp lịch',
    };
  if (!summary.applicationsClosed)
    return {
      step: 'campaign',
      title: 'Đóng nhận đơn trước khi xác nhận lịch',
      text: `Lịch nháp đã hợp lệ, nhưng chiến dịch còn nhận đơn đến hết ${formatCalendarDate(campaign.closesOn)}. Chờ qua ngày đó, hoặc đổi Đóng đơn sang một ngày đã qua.`,
      to: executiveRoutes.campaign(id),
      action: 'Đổi ngày đóng đơn',
    };
  return {
    step: 'schedule',
    title: 'Xác nhận lịch phỏng vấn',
    text: 'Mọi lượt đã hợp lệ. Sau khi xác nhận, người phỏng vấn và ứng viên mới thấy lịch.',
    to: executiveRoutes.schedule(id),
    action: 'Mở xếp lịch',
  };
}

const STEP_LINKS = [
  ['campaign', 'Chiến dịch', executiveRoutes.campaign],
  ['setup', 'Thiết lập phỏng vấn', executiveRoutes.interviewSetup],
  ['review', 'Duyệt đơn', executiveRoutes.review],
  ['schedule', 'Xếp lịch', executiveRoutes.schedule],
  ['results', 'Kết quả', executiveRoutes.results],
];

/** The five steps of a campaign. The links work before (or without) the progress data. */
export function useCampaignProgress(campaignId) {
  const base = campaignId
    ? `/api/executive/campaigns/${encodeURIComponent(campaignId)}`
    : null;
  const campaign = useApiResource(base);
  const setup = useApiResource(base && `${base}/interview-setup`);
  const schedule = useApiResource(base && `${base}/schedule`);

  // Refresh after any save, and on navigation in case another user changed the campaign.
  const { pathname } = useLocation();
  const lastPathname = useRef(pathname);
  const [reloadCampaign, reloadSetup, reloadSchedule] = [
    campaign.reload,
    setup.reload,
    schedule.reload,
  ];
  useEffect(() => {
    const reload = () => {
      reloadCampaign();
      reloadSetup();
      reloadSchedule();
    };
    if (lastPathname.current !== pathname) {
      lastPathname.current = pathname;
      reload();
    }
    window.addEventListener(API_CHANGED_EVENT, reload);
    return () => window.removeEventListener(API_CHANGED_EVENT, reload);
  }, [pathname, reloadCampaign, reloadSetup, reloadSchedule]);

  if (!campaignId) return null;
  const parts = [campaign, setup, schedule];
  const ready = parts.every((part) => part.data);
  const args = ready
    ? [
        campaign.data.campaign,
        setup.data.interviewSetup,
        schedule.data.schedule,
        schedule.data.summary,
      ]
    : null;
  const next = args ? nextFor(...args) : null;
  const states = args ? stepsFor(...args) : {};
  return {
    campaign: campaign.data?.campaign ?? null,
    error: ready ? null : (parts.find((part) => part.error)?.error ?? null),
    retry: () => parts.forEach((part) => part.retry()),
    next,
    steps: STEP_LINKS.map(([key, label, to], index) => {
      const step = states[key] ?? { state: 'todo', detail: '' };
      const isNext = key === next?.step && step.state !== 'warning';
      return {
        key,
        label,
        number: index + 1,
        to: to(campaignId),
        detail: step.detail,
        state: isNext ? 'current' : step.state,
      };
    }),
  };
}
