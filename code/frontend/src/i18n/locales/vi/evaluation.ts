export const evaluation = {
  tasks: {
    title: 'Tiến độ công việc',
    empty: 'Dự án hiện chưa có công việc nào. Hãy thêm công việc mới để bắt đầu triển khai kế hoạch.',
    all_done: 'Tuyệt vời! Toàn bộ {{total}} công việc đã được hoàn thành 100%.',
    healthy: 'Tiến độ rất tốt: Đã hoàn thành {{done}}/{{total}} công việc ({{rate}}%), không có công việc nào bị quá hạn.',
    warning_overdue: 'Cần chú ý: Đã xong {{done}}/{{total}} việc ({{rate}}%), nhưng đang có {{overdue}} công việc bị quá hạn chưa hoàn thành.',
    in_progress: 'Đang triển khai: Đã hoàn thành {{done}}/{{total}} việc ({{rate}}%), {{inProgress}} việc đang làm.',
    low_rate: 'Tiến độ chậm: Mới đạt {{rate}}% hoàn thành ({{done}}/{{total}} việc), {{overdue}} việc quá hạn cần đôn đốc.',
  },
  roadmap: {
    title: 'Tiến độ cột mốc lộ trình',
    empty: 'Dự án chưa thiết lập lộ trình hoặc cột mốc nào.',
    all_done: 'Toàn bộ {{total}} cột mốc trong lộ trình đã hoàn thành xuất sắc!',
    healthy: 'Lộ trình đang bám sát kế hoạch: Hoàn thành {{done}}/{{total}} cột mốc ({{rate}}%).',
    warning_overdue: 'Cảnh báo lộ trình: Có {{overdue}} cột mốc đã quá hạn hoàn thành.',
  },
  workload: {
    title: 'Phân bổ khối lượng công việc thành viên',
    empty: 'Chưa có dữ liệu phân công công việc cho thành viên.',
    overloaded: 'Có thành viên đang gánh hơn 5 công việc cùng lúc, cân nhắc chia tải để đảm bảo chất lượng.',
    balanced: 'Khối lượng công việc phân bổ đồng đều giữa các thành viên.',
  },
};
