export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/stats/index',
    'pages/records/index',
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#ffffff',
    navigationBarTitleText: '收款记录助手',
    navigationBarTextStyle: 'black',
  },
  tabBar: {
    color: '#999999',
    selectedColor: '#1890ff',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '上传',
        iconPath: './assets/tabbar/upload.png',
        selectedIconPath: './assets/tabbar/upload-active.png',
      },
      {
        pagePath: 'pages/records/index',
        text: '记录',
        iconPath: './assets/tabbar/list.png',
        selectedIconPath: './assets/tabbar/list-active.png',
      },
      {
        pagePath: 'pages/stats/index',
        text: '统计',
        iconPath: './assets/tabbar/chart-bar-big.png',
        selectedIconPath: './assets/tabbar/chart-bar-big-active.png',
      },
    ],
  },
});