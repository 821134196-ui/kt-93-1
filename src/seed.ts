import { store } from './store/inMemoryStore';
import dayjs from 'dayjs';

export function seedData() {
  console.log('Seeding initial data...');

  store.addResource({
    name: '大会议室 A',
    type: 'meeting_room',
    location: '3楼 301',
    capacity: 20,
    description: '配备投影仪、视频会议系统的大型会议室',
    availableHours: {
      weekdayStart: '08:00',
      weekdayEnd: '20:00',
      weekendStart: '09:00',
      weekendEnd: '18:00',
    },
    tags: ['大型', '视频会议'],
    features: ['投影仪', '白板', '视频会议系统', 'WiFi'],
    isActive: true,
  });

  store.addResource({
    name: '中会议室 B',
    type: 'meeting_room',
    location: '3楼 302',
    capacity: 10,
    description: '中型团队会议使用',
    availableHours: {
      weekdayStart: '08:00',
      weekdayEnd: '20:00',
    },
    tags: ['中型'],
    features: ['电视屏幕', '白板'],
    isActive: true,
  });

  store.addResource({
    name: '小会议室 C',
    type: 'meeting_room',
    location: '2楼 201',
    capacity: 4,
    description: '适合小组讨论',
    availableHours: {
      weekdayStart: '08:00',
      weekdayEnd: '20:00',
    },
    tags: ['小型'],
    features: ['白板'],
    isActive: true,
  });

  store.addResource({
    name: '便携投影仪 1号',
    type: 'projector',
    location: 'IT 设备柜',
    description: '爱普生高清投影仪，可外借',
    tags: ['高清'],
    features: ['1080P', 'HDMI', '无线投屏'],
    isActive: true,
  });

  store.addResource({
    name: '视频会议设备',
    type: 'video_conference',
    location: '3楼 301',
    description: 'Zoom Room 视频会议系统',
    tags: ['Zoom'],
    features: ['4K摄像头', '麦克风阵列', '远程控制'],
    isActive: true,
  });

  store.addResource({
    name: '访客车位 A01',
    type: 'parking',
    location: '地下停车场 A区',
    description: '预留访客专用车位',
    tags: ['访客'],
    isActive: true,
  });

  store.addResource({
    name: '访客车位 A02',
    type: 'parking',
    location: '地下停车场 A区',
    description: '预留访客专用车位',
    tags: ['访客'],
    isActive: true,
  });

  const now = dayjs();
  const bookingsSeed = [
    {
      title: '产品周会',
      resourceIndex: 0,
      offsetHours: 1,
      durationHours: 1,
      user: 'user-001',
      userName: '张三',
      department: '产品部',
    },
    {
      title: '技术评审会',
      resourceIndex: 1,
      offsetHours: 3,
      durationHours: 2,
      user: 'user-002',
      userName: '李四',
      department: '技术部',
    },
    {
      title: '客户演示',
      resourceIndex: 0,
      offsetHours: 24,
      durationHours: 1.5,
      user: 'user-003',
      userName: '王五',
      department: '销售部',
    },
  ];

  for (const seed of bookingsSeed) {
    const resources = store.getResources();
    const resource = resources[seed.resourceIndex];
    if (resource) {
      const startTime = now.add(seed.offsetHours, 'hour').toDate();
      const endTime = now.add(seed.offsetHours + seed.durationHours, 'hour').toDate();
      store.addBooking({
        resourceIds: [resource.id],
        title: seed.title,
        userId: seed.user,
        userName: seed.userName,
        userDepartment: seed.department,
        startTime,
        endTime,
        status: 'approved',
        approvalStatus: 'approved',
        requiresApproval: false,
      });
    }
  }

  const resources = store.getResources();
  if (resources.length > 0) {
    store.addMaintenanceWindow({
      resourceId: resources[0].id,
      start: now.add(7, 'day').hour(20).minute(0).second(0).toDate(),
      end: now.add(7, 'day').hour(22).minute(0).second(0).toDate(),
      reason: '设备维护升级',
    });
  }

  console.log(`Seeded ${store.getResources().length} resources`);
  console.log(`Seeded ${store.getBookings().length} bookings`);
  console.log(`Seeded ${store.getMaintenanceWindows().length} maintenance windows`);
}

seedData();
