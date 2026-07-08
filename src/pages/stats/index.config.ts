export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '收款统计',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black',
    })
  : {
      navigationBarTitleText: '收款统计',
      navigationBarBackgroundColor: '#ffffff',
      navigationBarTextStyle: 'black',
    };